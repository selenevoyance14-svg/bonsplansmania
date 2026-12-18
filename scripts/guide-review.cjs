/* eslint-disable @typescript-eslint/no-require-imports -- Scripts Node CommonJS (.cjs). */
// Exécution locale par npm run guides:inventory ou npm run guides:check.
const fs = require('node:fs')
const {execFileSync} = require('node:child_process')
const matter = require('gray-matter')
const {readGuide} = require('../src/lib/product-guide.ts')
const manual = require('../functions/data/manual-affiliate-mapping.json')
const generated = fs.existsSync('functions/data/affiliate-mapping.json') ? require('../functions/data/affiliate-mapping.json') : {}
const mappings = {...generated,...manual}
const git = (...args) => execFileSync('git', args, {encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim().split('\n').filter(Boolean)
const special = /^(concours|test|code-promo|calendrier|echantillon|jeu-concours|box-beaute)/
const custom = new Set([...fs.readFileSync('src/app/article/[slug]/page.tsx','utf8').matchAll(/is\w+Guide = slug === "([^"]+)"/g)].map(m=>m[1]))
function suggest(title) {
  if (/compar(?:er|atif|ez|aison)|choisir entre|\bversus\b|\bvs\b|quel.{0,50}choisir|différences entre|\bou\b.{2,48}\?/i.test(title)) return 'comparatif'
  if (/sélection|idées? cadeaux|cadeaux à|\btop \d+|(?:\d+|trois|quatre|cinq|six|sept|huit|neuf|dix) (?:parfums|aspirateurs|modèles|cadeaux|coffrets|idées|jouets|offres|bons plans|produits|jeux|crèmes|livres|soins|références|appareils)\b/i.test(title)) return 'selection'
}
function identity(raw) {
  try {
    let u=new URL(raw)
    for (let i=0;i<3;i++) {
      const next=['ued','redir','lp','url'].map(k=>u.searchParams.get(k)).find(v=>v?.startsWith('https://'))
      if (!next) break
      u=new URL(next)
    }
    const asin=u.pathname.match(/\/(?:dp|gp\/product)\/([A-Z0-9]{10})/i)?.[1]
    if (asin) return 'asin:'+asin.toUpperCase()
    if (u.pathname.length<6 || /\/(?:search|recherche|boutique|offres|promotions|categorie|collections?|s)\//i.test(u.pathname+'/')) return
    return u.host+u.pathname.replace(/\/$/,'')+(u.searchParams.get('activeVariant')||u.searchParams.get('variant')||'')
  }catch{return}
}
function inspect(file) {
  const {data:d,content}=matter.read(file),slug=file.split('/').pop().replace(/\.mdx$/,'')
  const aliases=new Map((d.affiliateLinks||[]).map(l=>[l.alias,l.url]))
  if(d.affiliateUrl)aliases.set(d.affiliateAlias||slug,d.affiliateUrl)
  const lookup=k=>aliases.get(k)||mappings[k]?.url
  const keys=new Set([...content.matchAll(/\/go\/([\w-]+)/g)].map(m=>m[1]))
  const ids=new Set([...aliases.values(),...[...keys].map(lookup),...Array.from(content.matchAll(/https?:\/\/[^\s"')<>]+/g),m=>m[0]).filter(u=>!/(bonsplansmania\.fr|\.(jpg|webp|png))/i.test(u))].map(identity).filter(Boolean))
  const guide=readGuide(d),reasons=[]
  const missing=[...keys].filter(k=>!lookup(k))
  if(missing.length) reasons.push('Alias à contrôler : '+missing.join(', '))
  if(d.presentation && !guide) reasons.push('Modèle invalide ou moins de deux références distinctes')
  if(guide){
    if (!guide.tip || guide.products.length!==d.products.length || new Set(guide.products.map(p=>p.id)).size!==guide.products.length) reasons.push('Conseil, identifiants ou fiches incomplets')
    for(const p of guide.products){
      if(!p.brand||!p.format||!p.alt||!p.advice||!p.photo?.startsWith('/images/')||!fs.existsSync('public'+p.photo)||!p.offers.length) reasons.push(p.id+' : fiche ou photo incomplète')
      for (const o of p.offers) {
        const url=lookup(o.alias)
        if (!url || !/^https?:/.test(url) || (o.asin && identity(url)!=='asin:'+o.asin)) reasons.push(o.alias+' : lien ou ASIN incohérent')
        if(!/^\d{4}-\d{2}-\d{2}$/.test(o.checked)||typeof o.available!=='boolean'||[o.cents,o.shipping].some(n=>!Number.isSafeInteger(n)||n<0)) reasons.push(o.alias+' : date, disponibilité, prix ou port à vérifier')
      }
    }
  }
  const title=String(d.title||slug)
  const intention=suggest(title)
  const multi=!!intention || (ids.size>1 && (/^\|.*\/go\//m.test(content)||/guide|idées|sélection|comparer|choisir|meilleurs|plusieurs modèles/i.test(title+' '+d.category+' '+d.description)||ids.size>=3))
  return {d,slug,title,guide,ids,keys,reasons,intention,multi,content}
}
function check(){
  let changed=[]
  try {
  let base=process.env.GUIDE_BASE || 'origin/main'
  try {git('rev-parse','--verify',base)}catch{base='HEAD'}
  if(git('rev-parse',base)[0]===git('rev-parse','HEAD')[0])base='HEAD^'
  let files
  try{files=git('diff','--name-only','--diff-filter=AM',base,'--','content')}catch{files=git('ls-files','content')}
  changed=[...files,...git('ls-files','--others','--exclude-standard','content')]
  } catch {
    console.warn('[Présentation] Historique Git absent, contrôle des modèles déclarés et des fichiers explicitement fournis.')
    changed=fs.readdirSync('content').filter(f=>f.endsWith('.mdx')).map(f=>'content/'+f).filter(f=>/^presentation:/m.test(fs.readFileSync(f,'utf8')))
  }
  const targets=new Set([...changed,...process.argv.slice(2).filter(f=>f.endsWith('.mdx'))])
  for(const file of targets){
    if(!file.endsWith('.mdx')||!fs.existsSync(file))continue
    const {d,reasons,multi,intention}=inspect(file)
    if(d.expired||d.published===false||special.test(d.category))continue
    if(!d.presentation && multi)reasons.push('Plusieurs produits possibles, vérifier le modèle '+(intention||'selection')+' ou confirmer le produit unique')
    if(reasons.length)console.warn('[Présentation]',file,reasons.join(' · '))
  }
}
function inventory(){
  const {isEffectivelyExpired}=require('../src/lib/articles.ts')
  const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Paris'}).format(new Date())
  const rows=[]
  let total=0,active=0
  for(const file of git('ls-files','content/*.mdx')){
    if(!fs.existsSync(file))continue
    total++
    const {d,slug,title,guide,ids,reasons,intention,multi,content}=inspect(file)
    if(String(d.date instanceof Date?d.date.toISOString():d.date||'').slice(0,10)>today||d.published===false||d.draft||d.archiveOnly||isEffectivelyExpired(d))continue
    active++
    if(special.test(d.category))continue
    const bespoke=custom.has(slug)
    if(!guide&&!bespoke&&d.category!=='guide'&&!intention&&ids.size<3)continue
    if(!guide&&!bespoke&&d.category!=='guide'&&d.price&&!intention&&!/^\|.*\/go\//m.test(content))continue
    const info=!guide&&!bespoke&&!multi&&d.category==='guide'
    if(!guide&&!bespoke&&!multi&&!info)continue
    const dated=/black friday|french days|printemps 2026|été 2026|rentrée 2026|(?:septembre|octobre|novembre) 2026/i.test(title)||d.endDate && String(d.endDate instanceof Date?d.endDate.toISOString():d.endDate).slice(0,10)<today
    const count=guide?.products.length||ids.size
    const explicit=title.match(/(?:^|\s)(\d{1,2}) (?:idées|parfums|cadeaux|coffrets|modèles|références|produits|jouets|jeux|soins)\b/i)?.[1]
    if(!guide&&!bespoke&&!info){
      if(dated)reasons.push('Période passée, offre à recontrôler')
      if(count<2||explicit && Number(explicit)!==count)reasons.push('Nombre de références à confirmer')
      if(!d.image||/placeholder|\.svg/.test(d.image))reasons.push('Visuel à revoir')
      if(!intention)reasons.push('Intention à confirmer')
      if(/marchands|vendeurs|où acheter/i.test(title))reasons.push('Produit unique possible')
    }
    const status=info?'Guide informatif':bespoke?'Personnalisé':guide?'Pilote':reasons.length?'Avis requis':'Prêt à étudier'
    rows.push({title,url:'https://bonsplansmania.fr/article/'+slug,count:guide?String(count):bespoke?(explicit||'?'):count?('≈ '+count):'?',model:info?'guide':guide?.presentation||intention||(/compar|différences|avantages et inconvénients/i.test(content)?'comparatif':'selection'),status,priority:guide||bespoke?'Déjà traité':dated?'Recontrôler':/noël|cadeaux/i.test(title)?'1':'2',issues:info?'Préserver le format éditorial':reasons.join(' · ')|| (bespoke?'Rendu dédié à conserver':guide?'Validation visuelle':'Prix et stocks à vérifier avant reprise')})
  }
  rows.sort((a,b)=>a.priority.localeCompare(b.priority)||a.title.localeCompare(b.title,'fr'))
  fs.mkdirSync('reports',{recursive:true})
  fs.writeFileSync('reports/inventaire-guides.json',JSON.stringify({today,total,active,rows},null,2))
  require('./guide-inventory-html.cjs')({today,total,active,rows})
  console.log(total,active,rows.length)
}
if (require.main === module) { if (process.argv.includes('--inventory')) inventory(); else check() }
module.exports={suggest,inspect}
