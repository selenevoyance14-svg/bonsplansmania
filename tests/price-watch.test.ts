import {test} from "node:test";
import assert from "node:assert/strict";
import {createSessionCookie} from "../functions/api/admin/_auth";
import {handleDaily} from "../functions/api/admin/merchant-daily";
import {appendReport,watchState,type HistoryMap} from "../src/lib/price-watch";
import {DAY,type Scan} from "../src/lib/offer-triage";

const now=Date.parse("2026-12-27T09:00Z");
const item={slug:"robot",title:"Robot Kenwood Chef XL",merchant:"Darty",category:"bon-plan",updated:"",price:"150 €",canScan:true,multi:false,version:"abcdef12345678901234"};
function report(days:number,priceCents:number,extra:Partial<Scan>={}){
  const checkedAt=new Date(now-days*DAY).toISOString();
  const scan:Scan={version:item.version,product:item.title,stock:"in",priceCents,checkedAt,message:"ok",...extra};
  return {startedAt:checkedAt,finishedAt:checkedAt,scans:{robot:scan}};
}
test("Seuil exact entre relevés, jamais sur le prix éditorial ou une autre variante",()=>{
  const base=appendReport({},report(1,10000),now);
  function check(price:number,extra:Partial<Scan>={}){
    const r=report(0,price,extra);
    return watchState(item,r.scans.robot,appendReport(base,r,now).robot,now);
  }
  assert.equal(check(7500)?.drop,true);
  assert.equal(check(7501)?.drop,false);
  for(const change of [{product:"Autre modèle"},{identity:"vendeur différent"},{version:"a".repeat(20)},{deferred:true},{inaccessible:true},{stock:"unknown" as const}]){
    assert.equal(check(5000,change)?.drop,false);
  }
  assert.equal(watchState({...item,endDate:"2026-12-10"},undefined,undefined,now),undefined);
  assert.equal(watchState({...item,multi:true},undefined,undefined,now),undefined);
});
test("Retour de stock, dédoublonnage par jour, fenêtre de trente jours et fraîcheur",()=>{
  let h:HistoryMap={};
  for(let i=33;i>=1;i--)h=appendReport(h,report(i,10000),now-i*DAY);
  h=appendReport(h,report(1,10000,{stock:"out"}),now);
  const r=report(0,7000);
  h=appendReport(h,r,now);
  assert.equal(h.robot.points.length,30);
  const state=watchState(item,r.scans.robot,h.robot,now);
  assert.ok(state?.back&&state.drop);
  assert.equal(watchState(item,r.scans.robot,h.robot,now+DAY)?.current,undefined);
});
test("Session et origine requises, lien validé, liste privée transmise au job et retrait",async()=>{
  const kv=new Map<string,string>();
  const env={ADMIN_PASSWORD:"",GITHUB_TOKEN:"",ADMIN_SESSION_SECRET:"test-only",MERCHANT_REPORTS:{
    get:async(k:string)=>kv.get(k)??null,put:async(k:string,v:string)=>{kv.set(k,v)}
  }};
  const origin="https://bonsplansmania.fr";
  const cookie=(await createSessionCookie(env)).split(";")[0];
  const path=origin+"/api/admin/merchant-daily?watch=1";
  const change=(url:string,from=origin,auth=cookie,slug="")=>handleDaily(new Request(path,{method:slug?"DELETE":"PUT",
    headers:{cookie:auth,Origin:from,"Content-Type":"application/json"},body:JSON.stringify({url,title:item.title,slug,revision:slug})}),env);
  const url="https://www.darty.com/p/robot";
  assert.equal((await change(url,origin,"")).status,401);
  assert.equal((await change(url,"https://example.org")).status,401);
  assert.equal((await change("https://example.org/test")).status,400);
  const {watches}=await (await change(url)).json();
  assert.equal(watches.length,1);
  const job=(body:object,probe="")=>handleDaily(new Request(path,{method:"POST",headers:{"X-BPM-Probe":probe,"Content-Type":"application/json"},body:JSON.stringify(body)}),env,async()=>"ok",now);
  assert.deepEqual((await (await job({},"ready")).json()).watches,watches);
  assert.equal((await job(report(0,10000))).status,200);
  const view=await (await handleDaily(new Request(path,{headers:{cookie}}),env,undefined,now)).json();
  assert.equal(view.history.robot.points.length,1);
  assert.deepEqual((await (await change("",origin,cookie,watches[0].slug)).json()).watches,[]);
});
