import {customOffer,watchLimit,type CustomWatch} from "../src/lib/price-watch";
import {identityStatus} from "../functions/lib/daily-identity";
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import {getAllPublishedArticles} from "../src/lib/articles";
import {triageItem} from "../src/lib/triage-catalogue";
import {TYPES} from "../src/lib/offer-triage";
import {validReport,type DailyReport} from "../src/lib/daily-merchant";
import {collectDaily,type Target} from "./daily-merchant-run";

const endpoint="https://bonsplansmania.fr/api/admin/merchant-daily";
function inventory(){
  const targets:Target[]=[];
  for(const {meta} of getAllPublishedArticles()){
    if(!Object.hasOwn(TYPES,meta.category)||!meta.affiliateUrl)continue;
    const source=matter(fs.readFileSync(path.join(process.cwd(),"content",meta.slug+".mdx"),"utf8"));
    const item=triageItem(meta,source.data,source.content);
    if(item?.canScan)targets.push({item,url:meta.affiliateUrl});
  }
  return targets;
}
async function transmit(report?:DailyReport){
  const tokenUrl=new URL(process.env.ACTIONS_ID_TOKEN_REQUEST_URL!);
  tokenUrl.searchParams.set("audience",endpoint);
  // A Pages deployment may take longer than the scan. Verify readiness before any merchant requests.
  const retries=report?12:process.env.GITHUB_EVENT_NAME==="push"?50:6;
  let last="";
  for(let attempt=0;attempt<retries;attempt++){
    try{
      const auth=await fetch(tokenUrl,{redirect:"error",signal:AbortSignal.timeout(10000),
        headers:{Authorization:"Bearer "+process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN}});
      if(!auth.ok)throw new Error();
      const {value}=await auth.json() as {value:string};
      const headers=new Headers({"Content-Type":"application/json",Authorization:"Bearer "+value});
      if(!report)headers.set("X-BPM-Probe","ready");
      const response=await fetch(report?endpoint:endpoint+"?watch=1",{method:"POST",redirect:"error",signal:AbortSignal.timeout(15000),
        headers,body:JSON.stringify(report??{})});
      if(response.ok&&response.headers.get("content-type")?.includes("application/json")){
        const data=await response.json() as {saved?:boolean;ready?:boolean;coveredToday?:boolean;watches?:CustomWatch[]};
        // On deployment the previous API still answers "ready" until Pages switches versions.
        if(report ? data.saved===true : data.ready===true && typeof data.coveredToday==="boolean")
          return data;
      }
      const code=response.headers.get("X-BPM-Job");
      const info=code&&/^[a-z-]{1,20}$/.test(code)?code:"";
      const label="HTTP "+response.status+" "+info;
      if(last!==label){
        const local=response.status===401?await identityStatus(new Request(endpoint,{headers}),Date.now()):"";
        console.warn("Disponibilité du cockpit",label,local?"Contrôle local "+local:"");
        last=label;
      }
      const rollingOut=!report&&process.env.GITHUB_EVENT_NAME==="push"&&info==="keys";
      if(info&&response.status===401&&attempt>2&&!rollingOut)break;
    } catch {console.warn("Dépôt momentanément indisponible.");}
    if(attempt+1<retries)await new Promise(resolve=>setTimeout(resolve,30000));
  }
  throw new Error(report?"Dépôt du bilan impossible.":"Contrôle préalable indisponible.");
}
async function main(){
  const targets=inventory();
  if(process.argv.includes("--inventory")){console.log("%d fiches compatibles",targets.length);return}
  if(!process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN||!process.env.ACTIONS_ID_TOKEN_REQUEST_URL)throw new Error("Exécution planifiée requise");
  const probe=await transmit();
  if(probe.coveredToday && process.env.GITHUB_EVENT_NAME!=="workflow_dispatch"){
    console.log("Bilan du jour déjà disponible dans le cockpit.");
    return;
  }
  for(const watch of (probe.watches??[]).slice(0,watchLimit)){
    targets.push({item:customOffer(watch),url:watch.url});
  }
  const report=await collectDaily(targets);
  if(!validReport(report,Date.now())||!Object.keys(report.scans).length)throw new Error("Bilan incomplet.");
  await transmit(report);
  console.log("Bilan transmis au cockpit.");
}
main().catch(error=>{console.error(error instanceof Error ? error.message : "Échec de la collecte");process.exitCode=1;});
