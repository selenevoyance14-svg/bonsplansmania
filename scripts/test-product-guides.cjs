/* eslint-disable @typescript-eslint/no-require-imports -- Scripts Node CommonJS (.cjs). */
const assert = require('node:assert/strict')
const observed=(asin,override={})=>({asin,currency:'EUR',price:'12,00 €',priceAmount:12,oldPrice:'15,00 €',inStock:true,checkedAt:'2026-12-20T09:59:00Z',...override})
const {suggest,inspect} = require('./guide-review.cjs')
const {readGuide,delivered} = require('../src/lib/product-guide.ts')
const {cardFields} = require('../src/lib/card-fields.ts')
const matter = require('gray-matter')
const fs = require('node:fs')
const React = require('react')
const {renderToStaticMarkup} = require('react-dom/server')
const ts = require('typescript')
const test = require('node:test')

const pilots=['noel-thes-noirs-agrumes-kusmi-palais-des-thes','cadeaux-maitresse-atsem-cremes-mains-fin-ecole','noel-adopt-3-parfums-30ml-2026']
const model=i=>structuredClone(matter.read('content/'+pilots[i]+'.mdx').data)
test('Intention du lecteur',()=>{
  assert.equal(suggest('Aide-moi à choisir entre trois aspirateurs'),'comparatif')
  assert.equal(suggest('Trouve six cadeaux à moins de 20 €'),'selection')
})
test('Les deux vendeurs d’un seul produit ne créent pas un comparatif',()=>{
  const d=model(0)
  assert.equal(d.products[0].offers.length,2)
  assert.equal(readGuide({...d,products:d.products.slice(0,1)}),undefined)
})
test('Une archive, un guide et un bon plan individuel gardent le rendu classique',()=>{
  for(const name of ['bon-plan-greenweez-zen-arome-bolea-diffuseur-nebulisation-2026','oscaro-pieces-auto-pas-cher-bon-plan-2026','ninja-af180eu-6-2l-noir-darty-2026'])
    assert.equal(readGuide(matter.read('content/'+name+'.mdx').data),undefined)
})
test('Cartes accueil et données des trois pilotes',()=>{
  for(const slug of pilots){
    const {guide,reasons}=inspect('content/'+slug+'.mdx')
    assert.deepEqual(reasons,[])
    assert.equal(cardFields({meta:{guide},content:''}).multipleOffers,true)
    assert.equal(guide.products.length,3)
  }
  assert.equal(delivered(1150,590,3),4040)
  assert.equal(delivered(1195,390,2),2780)
  assert.equal(delivered(1195,undefined),undefined)
})
// Montage isolé du vrai composant, sans réseau ni modification du catalogue.
function render(data,live,expired=false) {
  const component={}
  const source=fs.readFileSync('src/app/components/GiftComparison.tsx','utf8')
  const js=ts.transpile(source,{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022})
  const modules = name => {
    if(name.endsWith('.css'))return {default:new Proxy({},{get:(_,key)=>String(key)})}
    if(name==='next/image')return {default:'img'}
    if(name.endsWith('/DealPilot'))return {useClock:()=>Date.parse('2026-12-20T10:00:00Z')}
    if(name.endsWith('amazon-offer-client'))return {useAmazonOffer:asin=>asin && live?.[asin]}
    return require(name)
  }
  new Function('exports','require',js)(component,modules)
  return renderToStaticMarkup(React.createElement(component.default,{guide:readGuide(data),expired}))
}
test('Prix Amazon indépendants, port inconnu, rupture et contrôle impossible',()=>{
  const data=model(0)
  const live=Object.fromEntries(data.products.flatMap(p=>p.offers.filter(o=>o.asin).map(o=>[o.asin,observed(o.asin,{price:(o.cents/100).toFixed(2).replace('.',',')+' €',priceAmount:o.cents/100})])))
  live.B085HV1KTB=observed('B085HV1KTB',{price:'13,33 €',priceAmount:13.33})
  const html=render(data,live)
  const amounts=[...html.matchAll(/<b>(.*?)<\/b>/g)].map(m=>m[1].slice(0,5))
  assert.equal(amounts[0],'13,33')
  for (const i of [1,2]) assert.equal(amounts[i],(data.products[i].offers[0].cents/100).toFixed(2).replace('.',','))
  const copy=structuredClone(data)
  const [a,b,c]=copy.products.map(p=>p.offers[0])
  delete a.shipping
  b.available=false
  delete c.cents
  delete c.available
  const result=render(copy,{...live,[b.asin]:observed(b.asin,{inStock:false}),[c.asin]:null})
  assert(result.includes('Port à vérifier')&&!result.includes('Port compris'))
  assert(!result.includes('/go/'+b.alias))
  const unknown = result.split('<section').find(card => card.includes('/go/'+c.alias))
  assert(unknown && unknown.includes('Prix à vérifier') && unknown.includes('Vérifier le prix'))
  assert(!/Indisponible au relevé|En stock|<b>[^<]*€/.test(unknown))
})


test('Une sélection marchande affiche les références supérieures et masque les baisses non établies',()=>{
  const data=matter.read('content/bon-plan-yesstyle-5-laits-demaquillants-coreens-2026.mdx').data
  const first=html=>html.split('</section>')[0].replace(/\u00a0/g,' ')
  const html=first(render(data))
  assert(html.includes('<b>12,22 €</b>'))
  assert(html.includes('<del>20,58 €</del>'))
  assert(html.includes('8,36 € d’économie (−40,6 %)'))
  assert.equal((html.match(/12,22/g)||[]).length,1)
  for(const reference of [1222,1000,undefined]){
    const copy=structuredClone(data)
    copy.products[0].offers[0].reference=reference
    const result=first(render(copy))
    assert(!result.includes('<del>'))
    assert(result.includes('Prix de référence non communiqué'))
  }
  const copy=structuredClone(data)
  copy.products[0].offers[0].available=false
  const unavailable=first(render(copy))
  assert(unavailable.includes('Indisponible au relevé'))
  assert(!unavailable.includes('/go/'+copy.products[0].offers[0].alias))
  assert(!unavailable.includes('<b>')&&!unavailable.includes('<del>'))
})


const firstAmazonCard=(data,live,expired=false)=>render(data,live,expired).split('</section>')[0].replace(/\u00a0/g,' ')
test('Le modèle Beurer affiche les prix avant/après Amazon sans autre réglage',()=>{
  const data={...model(0),comparisonModel:'beurer'},offer=data.products[0].offers[0],asin=offer.asin
  delete data.livePriceComparison
  const html=firstAmazonCard(data,{[asin]:observed(asin)})
  assert(html.includes('<b>12,00 €</b>'))
  assert(html.includes('<del>15,00 €</del>'))
  assert(html.includes('3,00 € d’économie (−20 %)'))
  assert(html.includes('Prix de référence Amazon (nature non précisée)'))
  assert(!html.includes('Ancien prix'))
  assert(html.includes('20/12 10:59 (Paris)'))
  assert.equal((html.match(/<b>12,00/g)||[]).length,1)
  for(const oldPrice of [undefined,'12,00 €','11,00 €','invalide']){
    const result=firstAmazonCard(data,{[asin]:observed(asin,{oldPrice})})
    assert(!result.includes('<del>')&&!result.includes('d’économie'))
    assert(result.includes('Prix de référence non communiqué'))
  }
})
test('Un contrôle Amazon invalide ne reprend jamais le prix, la référence ou le stock du MDX',()=>{
  const data=model(0),offer=data.products[0].offers[0],asin=offer.asin
  Object.assign(offer,{cents:100,reference:9900,basis:'Ancien prix',available:true})
  const invalid=[null,observed(asin,{checkedAt:'2026-12-20T03:59:59Z'}),observed(asin,{checkedAt:'2026-12-20T10:00:01Z'}),observed(asin,{checkedAt:'invalide'}),observed(asin,{asin:'B000000000',inStock:false}),observed(asin,{currency:'USD'}),observed(asin,{priceAmount:99}),observed(asin,{inStock:undefined}),observed(asin,{price:undefined})]
  for(const live of invalid){
    const html=firstAmazonCard(data,{[asin]:live})
    assert(html.includes('Prix à vérifier')&&html.includes('Vérifier le prix'))
    assert(!/<b>|<del>|Indisponible au relevé|99,00|1,00/.test(html))
    assert(!html.includes('Relevé du'))
  }
  offer.available=false
  assert(!firstAmazonCard(data,{}).includes('Indisponible au relevé'))
})
test('Une rupture fraîche ou une archive ne garde ni prix ni bouton Amazon',()=>{
  const data=model(0),offer=data.products[0].offers[0],asin=offer.asin
  for(const html of [firstAmazonCard(data,{[asin]:observed(asin,{inStock:false})}),firstAmazonCard(data,{[asin]:observed(asin)},true)]){
    assert(html.includes('Indisponible au relevé'))
    assert(!html.includes('/go/'+offer.alias))
    assert(!/<b>|<del>/.test(html))
  }
})


test('Une offre nommée Amazon sans ASIN ne devient pas un prix manuel',()=>{
  const data=model(0),offer=data.products[0].offers[0]
  delete offer.asin
  Object.assign(offer,{merchant:'Amazon',cents:100,reference:9900,available:true,localPrice:true})
  const html=firstAmazonCard(data,{})
  assert(html.includes('Prix à vérifier')&&html.includes('Vérifier le prix'))
  assert(!/<b>|<del>|Indisponible au relevé/.test(html))
  assert(!html.includes('Relevé du'))
})


test('Quatre anciens modèles conservent leur HTML et leurs règles CSS',()=>{
  const fixture=require('./fixtures/gift-comparison-legacy.json')
  assert(fs.readFileSync('src/app/components/GiftComparison.module.css','utf8').startsWith(fixture.css))
  for(const entry of fixture.cases){
    assert.equal(readGuide(entry.data).comparisonModel,undefined)
    assert.equal(render(entry.data,entry.live),entry.html,entry.slug)
  }
  const data=model(0)
  assert.equal(readGuide({...data,comparisonModel:'inconnu'}).comparisonModel,undefined)
  assert.equal(readGuide({...data,presentation:'selection',comparisonModel:'beurer'}).comparisonModel,undefined)
})
test('Un nouveau brouillon Amazon utilise Beurer par défaut et ne remplace jamais un fichier',()=>{
  const os=require('node:os'),path=require('node:path')
  const {createAmazonComparison}=require('./new-amazon-comparison.cjs')
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'bpm-new-comparison-'))
  try{
    const args={slug:'comparatif-test',title:'Deux produits à comparer',contentDir:dir,now:new Date('2026-12-20T23:30:00Z')}
    const file=createAmazonComparison(args),original=fs.readFileSync(file,'utf8'),data=matter(original).data
    assert.equal(data.comparisonModel,'beurer')
    assert.equal(data.presentation,'comparatif')
    assert.equal(data.published,false)
    assert.equal(data.date,'2026-12-21')
    assert.equal(data.updated,data.date)
    assert.equal(data.price,undefined)
    assert.deepEqual(data.products,[])
    assert.throws(()=>createAmazonComparison(args),{code:'EEXIST'})
    assert.equal(fs.readFileSync(file,'utf8'),original)
    assert.throws(()=>createAmazonComparison({...args,slug:'../ecraser'}),/Slug invalide/)
  }finally{fs.rmSync(dir,{recursive:true,force:true})}
})
test('Le tableau Beurer et les cartes retirent ensemble toute comparaison non justifiée',()=>{
  const data={...model(0),comparisonModel:'beurer'}
  const live=Object.fromEntries(data.products.map(p=>[p.offers[0].asin,observed(p.offers[0].asin)]))
  const prices=html=>({cards:html.split('Les modèles en un coup d’œil')[0],table:html.split('Les modèles en un coup d’œil')[1]})
  const good=prices(render(data,live))
  assert(good.cards.includes('<del>15,00'))
  assert(good.table.includes('<del>15,00'))
  for(const override of [{oldPrice:undefined},{oldPrice:'12,00 €'},{oldPrice:'11,00 €'},{checkedAt:'2026-12-20T03:59:59Z'}]){
    const all=Object.fromEntries(Object.keys(live).map(key=>[key,observed(key,override)]))
    const html=render(data,all)
    assert(!html.includes('<del>')&&!html.includes('d’économie'))
  }
})

test('Le tableau mixte conserve les prix Amazon et les références datées du marchand',()=>{
  const data={...model(0),comparisonModel:'beurer',livePriceComparison:true}
  const asin=data.products[0].offers[0].asin
  const shop={merchant:'Boutique',alias:'boutique-test',checked:'2026-12-20',available:true,cents:3999,reference:9900,basis:'Prix barré du marchand'}
  data.products[1].offers=[shop]
  const table=(expired=false)=>render(data,{[asin]:observed(asin)},expired).split('<table>').pop().replace(/\u00a0/g,' ')
  const html=table()
  assert(html.includes('12,00 €') && html.includes('15,00 €'))
  assert(html.includes('/go/boutique-test') && html.includes('39,99 €'))
  assert(html.includes('Prix barré du marchand') && html.includes('99,00 €') && html.includes('59,01 €'))
  assert(!table(true).includes('39,99 €'))
  shop.available=false
  assert(!table().includes('/go/boutique-test') && !table().includes('39,99 €'))
})

test('Le prix par lame suit le lot disponible dans la carte et le tableau',()=>{
  const data={...model(0),comparisonModel:'beurer',quantity:1}
  const item=data.products[0],asin=item.offers[0].asin
  const view=(amount,stock=true)=>render(data,{[asin]:observed(asin,{priceAmount:amount,price:amount.toFixed(2).replace('.',',')+' €',inStock:stock})}).replace(/\u00a0/g,' ')
  assert(!view(30.38).includes('par lame'))
  for(const [count,amount,unit] of [[3,30.38,'10,13'],[4,43.50,'10,88'],[5,51.73,'10,35'],[5,50,'10,00']]){
    item.unitPrice={count,label:'lame'}
    const parts=view(amount).split('<table>')
    assert.equal(parts.length,2)
    for(const html of parts)assert(html.includes(unit+' € par lame'))
  }
  assert(!view(50,false).includes('par lame'))
  assert(!render(data,{}).includes('par lame'))
  item.unitPrice.count=0
  assert(!view(50).includes('par lame'))
})
