import type {ArticleMeta} from './articles'
import {amazonHeading, type AmazonHeading} from './amazon-heading'

export type ProductHeading = AmazonHeading & {merchant: string}

const shops: Record<string,string> = {
  'manomano.fr':'ManoMano', 'pranarom.fr':'Pranarôm','wkl.belleaunaturel.fr':'Belle au Naturel',
  'e.leclerc':'E.Leclerc', 'baija.com':'BAÏJA', 'ttanalytics.zigbuy.fr':'Zigbuy',
  'ricaud.com':'Dr Pierre Ricaud', 'mademoiselle-bio.com':'Mademoiselle Bio',
  'fr.loccitane.com':'L’Occitane', 'atelierdusourcil.com':'L’Atelier du Sourcil',
  'histoiredor.com':'Histoire d’Or','dolce-gusto.fr':'Dolce Gusto','mademoiselleconfettis.com':'Mademoiselle Confettis',
  'page.biotyfullbox.fr':'Biotyfull Box','shop.biotyfullbox.fr':'Biotyfull Box','biotyfullbox.fr':'Biotyfull Box',
  'prescriptionlab.com':'Prescription Lab','madeinsport.com':'Made in Sport','cartenoire.fr':'Carte Noire',
  'fr.maped.com':'Maped','christopherobin.fr':'Christophe Robin','laboiterose.fr':'La Boîte Rose',
  'ioma-paris.com':'IOMA Paris','bebeboutik-prive.fr':'Bebeboutik','bears-with-benefits.fr':'Bears with Benefits',
  'fr.igraal.com':'iGraal','francoisesaget.com':'Françoise Saget','musculation.com':'Musculation.com'
}

// Short affiliate URLs have no readable destination. Use the shop identified in the article.
const destinations: [RegExp,string][] = [
  [/cdiscount/,'Cdiscount'], [/darty/,'Darty'], [/pin-up-secret/,'Pin Up Secret'],
  [/^dewalt-kit-7|^ventilateur-plafond-lampe|^bon-plan-bestway-power/,'ManoMano'],
  [/^bon-plan-acorelle/,'Greenweez'], [/^bon-plan-revitalash/,'L’Atelier du Sourcil'],
  [/^blissim/,'Blissim'], [/^prescription-lab/,'Prescription Lab'], [/^3-nouvelles-box/,'Glowria'],
  [/^dr-pierre-ricaud/,'Dr Pierre Ricaud'], [/bebeboutik/,'Bebeboutik'], [/aroma-zone/,'Aroma-Zone'],
  [/boite-rose/,'La Boîte Rose'], [/electro-depot/,'Electro Dépôt'], [/baija/,'BAÏJA'],
  [/private-sport-shop/,'Private Sport Shop']
]

export function productMerchant(meta:ArticleMeta) {
  const name=meta.merchant
  if(!name || /^(lk\.gt|fnty\.co)$/.test(name)) return destinations.find(([pattern])=>pattern.test(meta.slug))?.[1]
  if(shops[name]) return shops[name]
  if(/^[a-z-]+\.(fr|com)$/.test(name)) return name[0].toUpperCase()+name.split('.')[0].slice(1).replace(/-/g,' ')
  return name
}

export function merchantHeading(meta:ArticleMeta, data:Record<string,unknown>, multi:boolean): ProductHeading | undefined {
  if(!['bon-plan','bon-plan-beaute','box-beaute'].includes(meta.category) || meta.guide || meta.deal ||
    meta.amazonAsin || meta.merchant==='Amazon' || data.products || data.presentation==='selection' || data.presentation==='comparatif') return
  const explicit=data.contentType==='product' || data.presentation==='single'
  const product=explicit || /^(?:adidas-|christophe-robin-demel|purito-seoul-|atida-nuxe-cof|rochas-audace|bon-plan-lookfantastic-duo|bon-plan-dr-pierre-ricaud-trousse|bon-plan-leclerc-siege-auto|zeeman-body-|bon-plan-maped-kidy|carrefour-macbook-neo)/.test(meta.slug)
  if(!product && (!meta.price || multi || /\bchacun(?:e)?\b/i.test(meta.title) || /^(?:guide-|comparatif-|selection-|bons-plans-|code-promo-|top-|hub-|private-sport-shop-|bebeboutik-ventes-|baija-cosmetiques-|bon-plan-ebuyclub)|-sondages?-|cashback|satisfait-ou-rembourse/.test(meta.slug)
    || /\b(?:sélection|comparatif|bons plans|ventes privées|idées cadeaux)\b/i.test(meta.title))) return
  const merchant=productMerchant(meta)
  if(!merchant) return
  const title=meta.title.replace(/\s*\(\d+(?:[.,]\d+)?\s*€\)(?=\s+à\s+\d)/i, '').replace(/^bon plan\s*[:–-]?\s+/i,'')
    .replace(/\s+(?:à partir de|à|dès|pour|au prix de|passe à|:)\s+\d[\d .,  ]*€.*$/i,'').trim()
    .replace(/\s*[:—–-]\s*dernier prix relevé de\s+[\d .,  ]+€(.*)$/i,'$1')
    .replace(/\s+\(?\d+[,.]\d{2}\s*€\)?$/,'')
    .replace(/\s+chez (.+)$/i,(full,shop:string)=>shop.toLowerCase()===merchant.toLowerCase()?'':full)
  const display=data.productDisplay && typeof data.productDisplay==='object' ? data.productDisplay : undefined
  return {...amazonHeading(title || meta.title,meta.description,'',display,meta.variant),merchant}
}
