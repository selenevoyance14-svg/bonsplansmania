/* eslint-disable @typescript-eslint/no-require-imports -- Scripts Node CommonJS (.cjs). */
const assert = require('node:assert/strict')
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
const model=i=>matter.read('content/'+pilots[i]+'.mdx').data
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
function render(data,live) {
  const component={}
  const source=fs.readFileSync('src/app/components/GiftComparison.tsx','utf8')
  const js=ts.transpile(source,{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022})
  const modules = name => {
    if(name.endsWith('.css'))return {default:{}}
    if(name==='next/image')return {default:'img'}
    if(name.endsWith('amazon-offer-client'))return {useAmazonOffer:asin=>asin && live?.[asin]}
    return require(name)
  }
  new Function('exports','require',js)(component,modules)
  return renderToStaticMarkup(React.createElement(component.default,{guide:readGuide(data),expired:false}))
}
test('Prix Amazon indépendants, port inconnu, rupture et contrôle impossible',()=>{
  const data=model(0)
  const html=render(data,{B085HV1KTB:{price:'13,33 €'}})
  const amounts=[...html.matchAll(/<b>(.*?)<\/b>/g)].map(m=>m[1].slice(0,5))
  assert.equal(amounts[0],'13,33')
  for (const i of [1,2]) assert.equal(amounts[i],(data.products[i].offers[0].cents/100).toFixed(2).replace('.',','))
  const copy=structuredClone(data)
  const [a,b,c]=copy.products.map(p=>p.offers[0])
  delete a.shipping
  b.available=false
  delete c.cents
  delete c.available
  const result=render(copy)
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
