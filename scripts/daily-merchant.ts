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
async function publish(report:DailyReport){
  const tokenUrl=new URL(process.env.ACTIONS_ID_TOKEN_REQUEST_URL!);
  tokenUrl.searchParams.set("audience",endpoint);
  // New deployments may take longer than the first collection. Never print data or tokens.
  for(let attempt=0;attempt<18;attempt++){
    try {
      const auth=await fetch(tokenUrl,{redirect:"error",signal:AbortSignal.timeout(10000),
        headers:{Authorization:"Bearer "+process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN}});
      if(!auth.ok)throw new Error();
      const {value}=await auth.json() as {value:string};
      const response=await fetch(endpoint,{method:"POST",redirect:"error",signal:AbortSignal.timeout(15000),
        headers:{"Content-Type":"application/json",Authorization:"Bearer "+value},body:JSON.stringify(report)});
      if(response.ok&&response.headers.get("content-type")?.includes("application/json")&&
        (await response.json() as {saved?:boolean}).saved===true)return;
      console.warn("Dépôt du bilan en attente (HTTP %d).",response.status);
    } catch {console.warn("Dépôt momentanément indisponible.");}
    if(attempt<17)await new Promise(resolve=>setTimeout(resolve,30000));
  }
  throw new Error("Dépôt du bilan impossible.");
}
async function main(){
  const targets=inventory();
  if(process.argv.includes("--inventory")){console.log("%d fiches compatibles",targets.length);return}
  if(!process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN||!process.env.ACTIONS_ID_TOKEN_REQUEST_URL)throw new Error("Exécution planifiée requise");
  const report=await collectDaily(targets);
  if(!validReport(report,Date.now())||!Object.keys(report.scans).length)throw new Error("Bilan incomplet.");
  await publish(report);
  console.log("Bilan transmis au cockpit.");
}
main().catch(error=>{console.error(error instanceof Error ? error.message : "Échec de la collecte");process.exitCode=1;});
