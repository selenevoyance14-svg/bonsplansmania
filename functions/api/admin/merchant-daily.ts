import {isAuthenticated,json,sameOrigin,type AdminEnv} from "./_auth";
import {identityStatus} from "../../lib/daily-identity";
import {isMorningReport,validReport} from "../../../src/lib/daily-merchant";

import {changeWatch,listWatches,type Storage} from "../../lib/private-watches";
import {appendReport} from "../../../src/lib/price-watch";
type Env=AdminEnv&{MERCHANT_REPORTS?:Storage};
const key="cockpit:merchant-daily:v1";
const unavailable=()=>json({error:"Bilan indisponible. Le contrôle manuel reste disponible."},503);
export async function handleDaily(request:Request,env:Env,authorize=identityStatus,now=Date.now()){
  const post=request.method==="POST";
  const watch=new URL(request.url).searchParams.get("watch")==="1";
  const edit=watch&&["PUT","DELETE"].includes(request.method);
  if(!post&&!edit&&request.method!=="GET")return json({error:"Méthode refusée"},405);
  if(!sameOrigin(request)||(!post&&!await isAuthenticated(request,env)))return json({error:"Connexion requise"},401);
  if(post){
    const status=await authorize(request,now);
    if(status!=="ok")return json({error:"Connexion requise"},401,{"X-BPM-Job":status});
  }
  const db=env.MERCHANT_REPORTS;
  if(!db)return unavailable();
  try{
    if(edit)return await changeWatch(request,db);
    const raw=await db.get(key);
    const stored=raw?JSON.parse(raw):null;
    const previous=stored?.report??stored;
    const history=stored?.history??{};
    if(post&&request.headers.get("X-BPM-Probe")==="ready")return json({
      ready:true, ...(watch?{watches:await listWatches(db)}:{}), coveredToday:validReport(previous,now)&&isMorningReport(previous,now)
    });
    if(!post){
      const report=validReport(previous,now)?previous:null;
      const extra=watch?{history:stored?.history??(report?appendReport({},report,now):{}),watches:await listWatches(db)}:{};
      return json({report,...extra},200,{"Cache-Control":"private, no-store"});
    }
    if(!request.headers.get("Content-Type")?.startsWith("application/json")||Number(request.headers.get("Content-Length"))>2000000)
      return json({error:"Format refusé"},400);
    const text=await request.text();
    const report=text.length<=2000000?JSON.parse(text):null;
    if(!validReport(report,now)||!Object.keys(report.scans).length||Date.parse(report.finishedAt)<now-30*60000)
      return json({error:"Bilan invalide"},400);
    if(validReport(previous,now)&&Date.parse(previous.finishedAt)>=Date.parse(report.finishedAt))
      return json({saved:previous.finishedAt===report.finishedAt},previous.finishedAt===report.finishedAt?200:409);
    const base=!stored?.history&&validReport(previous,now)?appendReport({},previous,now):history;
    await db.put(key,JSON.stringify({report,history:appendReport(base,report,now)}),{expirationTtl:30*86400});
    return json({saved:true});
  }catch(e){return e instanceof SyntaxError?json({error:"JSON invalide"},400):unavailable()}
}
export const onRequest=({request,env}:{request:Request;env:Env})=>handleDaily(request,env);
