import {test} from "node:test";
import assert from "node:assert/strict";
import {createSessionCookie} from "../functions/api/admin/_auth";
import {handleDaily} from "../functions/api/admin/merchant-daily";
import {dailyDestination} from "../functions/lib/daily-destination";
import {allowedJob,identityStatus} from "../functions/lib/daily-identity";
import {collectDaily,planDaily} from "../scripts/daily-merchant-run";
import {dailyGroup,freshRead,isMorningReport,morningDue,validReport} from "../src/lib/daily-merchant";
import {DAY,type Scan,type TriageOffer} from "../src/lib/offer-triage";

const now=Date.parse("2026-12-14T07:30:00Z");
const checkedAt=new Date(now).toISOString();
const item:TriageOffer={slug:"robot",title:"Robot Kenwood Chef XL à 50 €",price:"50 €",merchant:"Carrefour",version:"abc123abc123abc123ab",canScan:true,multi:false,category:"bon-plan",updated:"2026-11-26",threshold:now+3*DAY+3*3600000};
const url="https://www.carrefour.fr/p/robot";
const scan:Scan={product:"Kenwood Chef XL",version:item.version,stock:"in",priceCents:5000,checkedAt,message:"Lecture simple"};
const report={startedAt:checkedAt,finishedAt:checkedAt,scans:{robot:scan}};

test("Lancement à J18 avant les autres fiches du magasin, même le matin. Ni Amazon, ni codes, ni archives à échéance dépassée.",()=>{
  const changes=[{slug:"other",threshold:now+9*DAY},{slug:"old",threshold:now-DAY},{slug:"am",merchant:"Amazon"},{slug:"code",canScan:false},
    {slug:"yt",multi:true},{slug:"date",endDate:"2026-12-12"},{},{slug:"robot"}];
  const rows=planDaily(changes.map(v=>({item:{...item,...v},url})),now);
  assert.deepEqual(rows.flat().map(r=>r.item.slug),["robot","old","other"]);
  assert.deepEqual(planDaily([{item,url:"https://amazon.fr/dp/AAA"}],now),[]);
});
test("Prix à la hausse, baisse, offre identique, rupture, absence de réponse et lecture incertaine",()=>{
  const group=(patch:Partial<Scan>)=>dailyGroup(item,{...scan,...patch},now);
  assert.equal(group({}),"same");
  assert.equal(group({priceCents:5050}),"up");
  assert.equal(group({priceCents:4800}),"down");
  assert.equal(group({stock:"out"}),"out");
  assert.equal(group({stock:"unknown"}),"manual");
  assert.equal(group({inaccessible:true}),"blocked");
  assert.equal(group({product:"Une autre référence"}),"manual");
  assert.equal(group({version:"wrong"}),"pending");
  assert.equal(dailyGroup({...item,endDate:"2026-12-12"},scan,now),"manual");
  assert.equal(dailyGroup({...item,title:"Robot Kenwood Chef 700g"},{...scan,product:"Kenwood Chef 200g"},now),"manual");
  assert.equal(freshRead(item,scan,now+DAY),undefined);
  assert.equal(freshRead(item,scan,now-1),undefined);
  assert.equal(dailyGroup({...item,canScan:false},scan,now),"manual");
});
test("Aucun clic court ou affilié. La page française directe de la référence est seule admissible.",()=>{
  assert.equal(dailyDestination("bon-plan-prozis-air-fryer-krisp-noir-novembre-2026","https://prozis.com/test")?.pathname,"/fr/fr/prozis/friteuse-numerique-air-fryer-krisp-noir");
  assert.equal(dailyDestination("autre","https://prozis.com/test"),undefined);
  for(const path of ["fr/fr/prozis/","fr/fr/checkout","fr/fr/prozis/produit?coupon=test","en/us/prozis/product"]){
    assert.equal(dailyDestination("autre","https://www.prozis.com/"+path),undefined);
  }
  assert.equal(dailyDestination(item.slug,"https://www.awin1.com/cread.php?ued="+encodeURIComponent(url))?.href,url);
});
test("Un refus suspend le marchand sans inventer des ruptures ni empêcher les autres relevés",async()=>{
  let t=now;
  const calls:string[]=[];
  const data=await collectDaily([{item,url},{item:{...item,slug:"other"},url:url+"2"},{item:{...item,slug:"deux",merchant:"Darty"},url:"https://www.darty.com/p/deux"}],{
    clock:()=>t,pause:async ms=>{t+=ms},read:async u=>{
      calls.push(u);
      if(u===url)return {inaccessible:true,stock:"unknown",message:"HTTP 403"};
      return scan;
    }
  });
  assert.equal(calls.length,2);
  assert.equal(data.scans.other.deferred,true);
  assert.equal(data.scans.deux.stock,"in");
  assert.ok(validReport(data,t));
  assert.ok(!JSON.stringify(data).includes("https://"));
});
test("Le bilan se lit en session privée. L’API refuse les modifications depuis le navigateur et les bilans invalides.",async()=>{
  const entries=new Map<string,string>();
  const env={ADMIN_PASSWORD:"",GITHUB_TOKEN:"",ADMIN_SESSION_SECRET:"test-only",MERCHANT_REPORTS:{
    get:async(k:string)=>entries.get(k)??null,put:async(k:string,v:string)=>{entries.set(k,v)}
  }};
  const endpoint="https://bonsplansmania.fr/api/admin/merchant-daily";
  const cookie=(await createSessionCookie(env)).split(";")[0];
  const post=(data:unknown)=>new Request(endpoint,{method:"POST",headers:{cookie,"Content-Type":"application/json"},body:JSON.stringify(data)});
  assert.equal((await handleDaily(new Request(endpoint),env)).status,401);
  assert.equal((await handleDaily(post(report),env)).status,401);
  const allow=async()=>"ok";
  const probe=post({});
  probe.headers.set("X-BPM-Probe","ready");
  assert.equal((await handleDaily(probe,env)).status,401);
  assert.deepEqual(await (await handleDaily(probe,env,allow,now)).json(),{ready:true,coveredToday:false});
  assert.equal(entries.size,0);
  assert.equal((await handleDaily(post({}),env,allow,now)).status,400);
  assert.equal((await handleDaily(post(report),env,allow,now)).status,200);
  assert.equal((await handleDaily(post(report),env,allow,now)).status,200);
  assert.deepEqual(await (await handleDaily(probe,env,allow,now)).json(),{ready:true,coveredToday:true});
  assert.deepEqual(await (await handleDaily(probe,env,allow,now+DAY)).json(),{ready:true,coveredToday:false});
  assert.deepEqual([...entries.keys()],["cockpit:merchant-daily:v1"]);
  const res=await handleDaily(new Request(endpoint,{headers:{cookie}}),env,allow,now);
  assert.equal(res.headers.get("Cache-Control"),"private, no-store");
  assert.deepEqual(await res.json(),{report});
  assert.equal((await handleDaily(new Request(endpoint,{headers:{cookie,origin:"https://example.org"}}),env)).status,401);
  assert.equal(validReport({...report,scans:{bad:{...scan,priceCents:-1}}},now),false);
});
test("Seul le lancement authentifié du workflow de production peut déposer le bilan",async()=>{
  const aud="https://bonsplansmania.fr/api/admin/merchant-daily";
  const repository="selenevoyance14-svg/bonsplansmania", ref="refs/heads/main";
  const kp=await crypto.subtle.generateKey({name:"RSASSA-PKCS1-v1_5",modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:"SHA-256"},true,["sign","verify"]);
  const jwk=await crypto.subtle.exportKey("jwk",kp.publicKey);
  const fetcher=async()=>Response.json({keys:[{...jwk,kid:"local"}]});
  const encoded=(v:unknown)=>Buffer.from(JSON.stringify(v)).toString("base64url");
  async function check(patch:Record<string,unknown>,corrupt=false,mode="live",age=0){
    const body=encoded({alg:"RS256",kid:"local"})+"."+encoded({iss:"https://token.actions.githubusercontent.com",repository,repository_id:"1189310183",ref,
      workflow_ref:repository+"/.github/workflows/controle-marchands.yml@"+ref,aud,event_name:"schedule",iat:now/1000,exp:now/1000+300,...patch});
    const sig=await crypto.subtle.sign("RSASSA-PKCS1-v1_5",kp.privateKey,new TextEncoder().encode(body));
    const req=new Request(aud,{headers:{authorization:"Bearer "+body+"."+(corrupt?"bad":Buffer.from(sig).toString("base64url"))}});
    if(mode==="live")return allowedJob(req,now,fetcher);
    const get=async()=>{
      if(mode==="error")throw new Error();
      return mode==="removed"?Response.json({keys:[]}):new Response("",{status:503});
    };
    return (await identityStatus(req,now,get,{fetchedAt:now-age,keys:[{...jwk,kid:"local"}]}))==="ok";
  }
  assert.ok(await check({}));
  for(const bad of [{aud:"elsewhere"},{ref:"refs/heads/temp"},{event_name:"pull_request"},{workflow_ref:"x"},{exp:now/1000},{repository_id:"1"}])assert.equal(await check(bad),false);
  assert.equal(await check({},true),false);
  assert.ok(await check({},false,"error",DAY));
  assert.ok(await check({},false,"503",DAY));
  assert.equal(await check({},true,"error",DAY),false);
  assert.equal(await check({},false,"removed",DAY),false);
  assert.equal(await check({},false,"error",7*DAY),false);
  assert.equal(await check({},false,"error",-1000),false);
});

test("Le bilan de 8 h 30 se base sur le jour de Paris, en hiver comme en été",()=>{
  for(const time of ["2026-12-15T07:30:00Z","2026-07-15T06:30:00Z"]){
    const t=Date.parse(time);
    assert(!morningDue(t-1));
    assert(morningDue(t));
    assert(isMorningReport({...report,finishedAt:new Date(t-4*3600000).toISOString()},t));
    assert(!isMorningReport({...report,finishedAt:new Date(t-9*3600000).toISOString()},t));
    assert(!isMorningReport({...report,finishedAt:time,scans:{}},t));
  }
});
