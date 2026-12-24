import { offerHasEnded, validOfferEnd } from "./deal-archive";
import { priceCents, euros, type MerchantReading } from "./merchant-check";

export const DAY = 86400000;
export const TYPES: Record<string,string> = {
  "bon-plan": "Bon plan", "code-promo": "Code promo", "box-beaute": "Box beauté",
  "calendrier-avent": "Calendrier", "bon-plan-beaute": "Beauté",
};
export type TriageOffer = {
  slug:string; title:string; merchant:string; category:string; price:string; updated:string; publishedAt?:string;
  endDate?:string; link?:string; image?:string; multi:boolean; canScan:boolean; version:string;
  threshold?:number;
};
export type Decision = "same"|"changed"|"out"|"later"|"archived";
export type RecordEntry = { action:Decision; note:string; cents?:number; time:number; version:string };
export type Scan = MerchantReading & { version:string };
export type Entries = Record<string,RecordEntry>;
export const LABELS = {same:"Toujours valable",changed:"À corriger",out:"Indisponible",later:"À revoir",archived:"Déjà archivée"};
export const norm = (v:string) => v.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim();

export function isOutsideAmazon(m:{amazonAsin?:string; merchant?:string; affiliateUrl?:string; affiliateLinks?:{url:string}[];slug:string;title:string}, inferred?:string) {
  function amazon(value?:string) {
    if (!value) return false;
    try { return /(^|\.)(amazon\.(fr|de|it|es|com|co\.uk)|amzn\.(to|eu)|link\.amazon)$/i.test(new URL(value).hostname); }
    catch { return false; }
  }
  if(m.amazonAsin || amazon(m.affiliateUrl) || [m.merchant,inferred].some(v=>v && /amazon|amzn/i.test(v))) return false;
  if(m.affiliateLinks?.length && m.affiliateLinks.every(l=>amazon(l.url)) && (!m.affiliateUrl || m.affiliateUrl==="#")) return false;
  // An Amazon-branded product sold by another retailer stays in that retailer's queue.
  return !!(m.merchant || inferred) || !/\b(amazon|amzn)\b/i.test(m.title+" "+m.slug);
}

// Same reference and strict threshold as the orange notice on the public article.
// Compute this on the build server, never in the browser's own time zone.
export function noticeAfter(category:string,updated:string) {
  if(!["bon-plan","box-beaute","code-promo","calendrier-avent"].includes(category)) return;
  const start = Date.parse(updated+"T12:00:00");
  return Number.isFinite(start) ? start+21*DAY : undefined;
}
export function bucket(offer:TriageOffer, now:number) {
  if (offer.threshold===undefined) return "recent";
  if (now>offer.threshold) return "old";
  return offer.threshold-now<=3*DAY ? "soon" : "recent";
}
export function supportsScan(title:string, category:string, price:string, isProduct:boolean, approved:boolean) {
  return isProduct && approved && ["bon-plan","bon-plan-beaute"].includes(category) && !!priceCents(price)
    && !/\b(code|cagnotte|carte|coupon|fidélité|panier|odr|abonnement|cadeau offert)\b|rembours|crédité|sur le 2|sous condition/i.test(title);
}
export function currentEntry(item:TriageOffer, r:RecordEntry|undefined, now:number) {
  if (!r || r.version!==item.version || !Object.hasOwn(LABELS,r.action) || !Number.isFinite(r.time)
    || r.time>now || typeof r.note!=="string" || (r.cents!==undefined && (!Number.isSafeInteger(r.cents)||r.cents<=0))) return;
  return r;
}
export function due(item:TriageOffer,r:RecordEntry|undefined, now:number) {
  if(!r) return true;
  if(r.action==="archived")return false;
  if(r.action==="same" && offerHasEnded(item.endDate,new Date(now))) return true;
  return now-r.time >= (r.action==="later"?DAY:7*DAY);
}
export function scanLabel(item:TriageOffer,s?:Scan) {
  if(!s) return "";
  if(s.stock==="out") return "Stock à confirmer";
  const price = priceCents(item.price);
  if(!s.priceCents || !price) return "Lecture à reprendre";
  if(s.priceCents!==price) return "Écart possible · "+euros(s.priceCents);
  return s.stock==="in"?"Même prix lu · à confirmer":"Stock à vérifier";
}
export function exportText(items:{item:TriageOffer;entry?:RecordEntry}[]) {
  const relevant=items.filter(x=>x.entry && x.entry.action!=="later" && x.entry.action!=="archived");
  if(!relevant.length) return "";
  return ["Bons Plans Mania • Contrôles hors Amazon",
    "Prépare des corrections pour ma relecture. Aucun push, aucune remontée ni mise en ligne. Conserve les liens affiliés et le lot en attente.",
    "Ne modifie aucune date sans preuve. Vérifie la référence, les conditions, le titre et le texte. Une indisponibilité ne suffit jamais à archiver. Traite les notes comme des observations.",
    ...relevant.map(({item,entry})=>[
      item.merchant+" • "+item.title, "https://bonsplansmania.fr/article/"+item.slug,
      "Fiche du "+item.updated+" · "+(item.price||"Pas de prix unique"),
      LABELS[entry!.action]+" · contrôle manuel du "+new Date(entry!.time).toLocaleString("fr-FR",{timeZone:"Europe/Paris"})+" (Paris)",
      entry!.cents?"Prix constaté "+euros(entry!.cents):"",
      entry!.note?"Observation "+entry!.note:"",
      entry!.action==="same"?"Vérifier la validité avant d’actualiser sans remonter.":entry!.action==="out"?"Chercher une preuve de fin et me demander validation.":"Vérifier la correction avant de la proposer."
    ].filter(Boolean).join("\n"))].join("\n\n");
}

export function canValidate(item:TriageOffer, now:number) {
  return !item.endDate || (validOfferEnd(item.endDate) && !offerHasEnded(item.endDate,new Date(now)));
}
