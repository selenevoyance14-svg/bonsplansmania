import {offerHasEnded,parisDay} from "./deal-archive";
import {freshRead,likelySameProduct,type DailyReport} from "./daily-merchant";
import {DAY,type Scan,type TriageOffer} from "./offer-triage";

export type CustomWatch = {slug:string;version:string;title:string;url:string;merchant:string};
export type Point = {time:number;cents?:number;out:boolean};
export type Series = {version:string;product:string;identity?:string;points:Point[]};
export type HistoryMap = Record<string, Series>;
export type WatchData = {report:DailyReport|null; history:HistoryMap; watches:CustomWatch[]};
export const watchLimit=20;
export function customOffer(w:CustomWatch):TriageOffer {
  return {...w,price:"",category:"bon-plan",updated:"",multi:false,canScan:true};
}

// One sample per Paris day. Failed requests cannot overwrite a usable observation.
export function appendReport(history:HistoryMap, report:DailyReport, now:number) {
  const result:HistoryMap=Object.create(null);
  for(const [slug,scan] of Object.entries(report.scans)){
    const old=Object.hasOwn(history,slug)?history[slug]:undefined;
    const points=old?.version===scan.version?old.points.filter(p=>p.time>now-30*DAY):[];
    if(old && points.length) result[slug]={...old,points};
    if(!scan.product || scan.deferred || scan.inaccessible ||
      !(scan.stock==="out" || (scan.stock==="in" && scan.priceCents))) continue;
    const time=Date.parse(scan.checkedAt);
    if(time<=now-30*DAY)continue;
    const same=old?.product===scan.product && old.identity===scan.identity;
    const last=points.at(-1);
    if(last && parisDay(new Date(last.time))===parisDay(new Date(time)))points.pop();
    const out=scan.stock==="out";
    result[slug]={version:scan.version,product:scan.product,identity:scan.identity,
      points:[...(same?points:[]),{time,out,cents:out?undefined:scan.priceCents}].slice(-30)};
  }
  return result;
}

export function watchState(item:TriageOffer, scan:Scan|undefined, series:Series|undefined, now:number){
  if(item.multi||!item.canScan||offerHasEnded(item.endDate,new Date(now)))return;
  const points=series?.version===item.version&&likelySameProduct(item.title,series.product)?
    series.points.filter(p=>p.time>now-30*DAY&&p.time<=now):[];
  const read=freshRead(item,scan,now);
  const last=points.at(-1);
  const current=read&&!read.inaccessible&&!read.deferred&&last&&last.time===Date.parse(read.checkedAt)
    &&read.product===series?.product&&read.identity===series?.identity?last:undefined;
  const before=current?points.slice(0,-1).reverse().find(p=>p.cents):undefined;
  const drop=!!(current?.cents&&before?.cents&&current.cents*4<=before.cents*3);
  const back=!!(current?.cents&&points.at(-2)?.out);
  return {points,current,before,drop,back,read};
}
