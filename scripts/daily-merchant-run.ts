import {inspectPage} from "../functions/lib/merchant-reading";
import {dailyDestination} from "../functions/lib/daily-destination";
import {offerHasEnded,parisDay} from "../src/lib/deal-archive";
import {type DailyReport} from "../src/lib/daily-merchant";
import {DAY,isOutsideAmazon,type TriageOffer} from "../src/lib/offer-triage";

export type Target={item:TriageOffer; url:string};
export function planDaily(input:Target[], now:number) {
  const groups=new Map<string,Target[]>(), seen=new Set<string>();
  const band=(item:TriageOffer)=>item.threshold===undefined?3:
    item.threshold>=now&&parisDay(new Date(item.threshold-3*DAY))<=parisDay(new Date(now))?0:item.threshold<=now?1:2;
  for(const {item,url} of input){
    if(!item.canScan||item.multi||!isOutsideAmazon(item)||seen.has(item.slug)||
       offerHasEnded(item.endDate,new Date(now)))continue;
    const direct=dailyDestination(item.slug,url);
    if(!direct)continue;
    seen.add(item.slug);
    const lines=groups.get(direct.hostname)??[];
    lines.push({item,url:direct.href});
    groups.set(direct.hostname,lines);
  }
  for(const lines of groups.values())lines.sort((a,b)=>band(a.item)-band(b.item)||b.item.updated.localeCompare(a.item.updated));
  return [...groups.values()].sort((a,b)=>band(a[0].item)-band(b[0].item)||b.length-a.length);
}

type Options={read?:typeof inspectPage; pause?:(ms:number)=>Promise<void>; clock?:()=>number};
export async function collectDaily(input:Target[],options:Options={}):Promise<DailyReport>{
  const {clock=Date.now,read=inspectPage,pause=(ms:number)=>new Promise<void>(resolve=>setTimeout(resolve,ms))}=options;
  const start=clock(),groups=planDaily(input,start);
  const scans:DailyReport["scans"]=Object.create(null);
  const deadline=start+22*60*1000;
  // One request at a time per origin. Round robin avoids a slow store starving the others.
  const nextAt=new Map<string,number>(),errors=new Map<string,number>();
  while(groups.length&&clock()<deadline){
    const batch=groups.splice(0,8);
    await Promise.all(batch.map(async group=>{
      const {item,url}=group.shift()!;
      const host=new URL(url).hostname;
      const wait=(nextAt.get(host)??0)-clock();
      if(wait>0)await pause(wait);
      const result=await read(url).catch(()=>({stock:"unknown" as const,inaccessible:true,message:"Lecture interrompue. Vérifie la fiche."}));
      scans[item.slug]={...result,version:item.version,checkedAt:new Date(clock()).toISOString()};
      nextAt.set(host,clock()+1400);
      const count=result.inaccessible?(errors.get(host)??0)+1:0;
      errors.set(host,count);
      if(count>=3||/HTTP (403|429)\b/.test(result.message)){
        for(const target of group)scans[target.item.slug]={stock:"unknown",deferred:true,message:"Lectures suspendues pour ce marchand après un refus ou plusieurs échecs. Contrôle manuel nécessaire.",version:target.item.version,checkedAt:new Date(clock()).toISOString()};
        group.length=0;
      }
    }));
    groups.push(...batch.filter(group=>group.length));
  }
  return {startedAt:new Date(start).toISOString(),finishedAt:new Date(clock()).toISOString(),scans};
}
