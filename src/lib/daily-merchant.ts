import {offerHasEnded,parisDay} from "./deal-archive";
import {priceCents} from "./merchant-check";
import {DAY, norm, type Scan, type TriageOffer} from "./offer-triage";

export type DailyReport = {startedAt:string; finishedAt:string; scans:Record<string, Scan>};
// The report is prepared ahead of 08:30 in Paris. Do not mix yesterday’s scan into today’s recap.
export function isMorningReport(report:DailyReport|null|undefined,now:number) {
  return !!report && Object.keys(report.scans).length>0 &&
    parisDay(new Date(report.finishedAt))===parisDay(new Date(now));
}
const parisClock=new Intl.DateTimeFormat("fr-FR",{timeZone:"Europe/Paris",hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
export function morningDue(now:number) {
  return parisClock.format(now)>="08:30";
}
export const dailyLabels = {
  up:"Prix en hausse", down:"Prix en baisse", out:"Rupture possible", blocked:"Accès impossible",
  same:"Prix identique", manual:"À vérifier", pending:"Sans relevé"
};
export type DailyGroup=keyof typeof dailyLabels;
export function freshRead(item:TriageOffer, scan:Scan|undefined, now:number) {
  if(!scan||scan.version!==item.version||!item.canScan)return;
  const age=now-Date.parse(scan.checkedAt);
  return age>=0&&age<DAY?scan:undefined;
}

function numbers(value:string):string[]{
  return norm(value).replace(/(\d)\s+(?=(ml|cl|kg|g|l|cm|mm)\b)/g,"$1").replace(/\d+(?:[,.]\d+)?\s*(?:€|%)/g,"").match(/\b\d+(?:[,.]\d+)?\b/g)??[];
}

// Prices from an unexpected model, another volume or an ambiguous variant
// must never count as a matching price. This is a reading, not an approval.
export function likelySameProduct(title:string, product?:string){
  if(!product)return false;
  const clean=(v:string)=>norm(v).replace(/(\d)\s+(?=(ml|cl|kg|g|l|cm|mm)\b)/g,"$1")
    .replace(/\d+(?:[,.]\d+)?\s*(?:€|%)/g," ").split(/[^a-z0-9]+/)
    .filter(w=>w.length>=3&&!/^(avec|chez|les|une|pour|sur|des|prozis|carrefour|amazon|produit|lot|offre|bon|plan)$/.test(w));
  const terms=new Set(clean(title)), matched=new Set(clean(product).filter(w=>terms.has(w)));
  const target=numbers(product);
  const model=(v:string)=>clean(v).filter(t=>/\d/.test(t)&&/[a-z]/.test(t)&&t.length>=3);
  const variants=(v:string)=>clean(v).filter(t=>/^(noir|noire|rose|bleu|bleue|blanc|blanche|vert|verte|rouge|orange|violet|violette|gris|grise)$/.test(t));
  return matched.size>=2&&variants(title).every(c=>clean(product).includes(c))&&model(title).every(m=>clean(product).includes(m))
    &&numbers(title).every(n=>target.includes(n));
}
export function dailyGroup(item:TriageOffer, scan:Scan|undefined, now:number):DailyGroup {
  if(offerHasEnded(item.endDate,new Date(now))||!item.canScan||item.multi)return "manual";
  const reading=freshRead(item,scan,now);
  if(!reading)return "pending";
  if(reading.inaccessible)return "blocked";
  if(!likelySameProduct(item.title,reading.product))return "manual";
  if(reading.stock==="out")return "out";
  const before=priceCents(item.price), current=reading.priceCents;
  if(!before||!current||reading.stock!=="in")return "manual";
  return current>before?"up":current<before?"down":"same";
}

export function validReport(data:unknown,now:number):data is DailyReport{
  if(!data||typeof data!=="object")return false;
  const report=data as DailyReport;
  const start=Date.parse(report.startedAt), end=Date.parse(report.finishedAt);
  if(!Number.isFinite(start)||!Number.isFinite(end)||start>end||end>now+60000||end-start>3600000||
    !report.scans||typeof report.scans!=="object"||Array.isArray(report.scans))return false;
  const entries=Object.entries(report.scans);
  return entries.length<=4000&&entries.every(([slug,s])=>{
    if(!/^[a-z0-9-]{1,250}$/.test(slug)||!s||typeof s!=="object"||
       !/^[a-f0-9]{20}$/.test(s.version)||!["in","out","unknown"].includes(s.stock))return false;
    const time=Date.parse(s.checkedAt);
    return time>=start&&time<=end&&typeof s.message==="string"&&s.message.length<600
      &&(s.identity===undefined||typeof s.identity==="string"&&s.identity.length<=500)
      &&(s.product===undefined||typeof s.product==="string"&&s.product.length<=180)
      &&(s.deferred===undefined||typeof s.deferred==="boolean")
      &&(s.inaccessible===undefined||typeof s.inaccessible==="boolean")
      &&(s.priceCents===undefined||Number.isSafeInteger(s.priceCents)&&s.priceCents>0&&s.priceCents<=99999999);
  });
}
