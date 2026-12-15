import {isAuthenticated,json,sameOrigin,type AdminEnv} from "./_auth";
import {identityStatus} from "../../lib/daily-identity";
import {isMorningReport,validReport} from "../../../src/lib/daily-merchant";

type Store={get(key:string):Promise<string|null>;put(key:string,text:string,opts:{expirationTtl:number}):Promise<void>};
type Env=AdminEnv&{MERCHANT_REPORTS?:Store};
// Single fixed, isolated key. No access to other keys, merchant URLs, or editorial actions.
const key="cockpit:merchant-daily:v1";
const unavailable=()=>json({error:"Bilan indisponible. Le contrôle manuel reste disponible."},503);
export async function handleDaily(request:Request,env:Env,authorize=identityStatus,now=Date.now()){
  const post=request.method==="POST";
  if(!post&&request.method!=="GET")return json({error:"Méthode refusée"},405);
  if(!sameOrigin(request)||(!post&&!await isAuthenticated(request,env)))return json({error:"Connexion requise"},401);
  if(post){
    const status=await authorize(request,now);
    if(status!=="ok")return json({error:"Connexion requise"},401,{"X-BPM-Job":status});
  }
  const db=env.MERCHANT_REPORTS;
  if(!db)return unavailable();
  try{
    const raw=await db.get(key);
    const previous=raw?JSON.parse(raw):null;
    if(post&&request.headers.get("X-BPM-Probe")==="ready")return json({
      ready:true, coveredToday:validReport(previous,now)&&isMorningReport(previous,now)
    });
    if(!post)return json({report:validReport(previous,now)?previous:null},200,{"Cache-Control":"private, no-store"});
    if(!request.headers.get("Content-Type")?.startsWith("application/json")||Number(request.headers.get("Content-Length"))>2000000)
      return json({error:"Format refusé"},400);
    const text=await request.text();
    const report=text.length<=2000000?JSON.parse(text):null;
    if(!validReport(report,now)||!Object.keys(report.scans).length||Date.parse(report.finishedAt)<now-30*60000)
      return json({error:"Bilan invalide"},400);
    if(validReport(previous,now)&&Date.parse(previous.finishedAt)>=Date.parse(report.finishedAt))
      return json({saved:previous.finishedAt===report.finishedAt},previous.finishedAt===report.finishedAt?200:409);
    await db.put(key,JSON.stringify(report),{expirationTtl:3*86400});
    return json({saved:true});
  }catch(e){return e instanceof SyntaxError?json({error:"JSON invalide"},400):unavailable()}
}
export const onRequest=({request,env}:{request:Request;env:Env})=>handleDaily(request,env);
