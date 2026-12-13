import {test} from 'node:test';
import assert from 'node:assert/strict';
import {unit,compareUnit,baskets,recipes,active,issue,blank,type Campaign} from '../src/lib/prozis';
import {prozisHost,readCsv,report,aliasesFor} from '../src/lib/prozis-revenue';
import {handle} from '../functions/api/prozis';
import {createSessionCookie} from '../functions/api/admin/_auth';
const day='2026-12-13';
// Simuler la campagne Prozis en dehors des dates réservées à Carrefour.
const now=Date.parse('2026-10-15');
const c:Campaign={...blank,title:'Exemple',conditions:'Test',position:'after',validated:true,startsAt:new Date(now-1).toISOString(),endsAt:new Date(now+100).toISOString()};
test('prix unitaires stricts, inconnus en dernier',()=>{
 for(const bad of ['dès 20 €','30 € offerts','12 € avec un code','avant 40 €','cadeau 8 €',''])assert.equal(unit(bad),null);
 assert.equal(unit('10,99 € au lieu de 20 €'),1099);
 for(const desc of [true,false])assert.deepEqual([null,1200,199,null].sort((a,b)=>compareUnit(a,b,desc)),desc?[1200,199,null,null]:[199,1200,null,null]);
});
test('plafonds, centimes, quantité et expiration',()=>{
 for(const r of recipes){
  const items=r.items.map(([slug])=>({slug,title:'Test',price:'1 €',expired:false}));
  const difference=r.cap-r.items.reduce((a,b)=>a+100*b[2],0)+100;
  const total=()=>baskets(items).find(b=>b.cap===r.cap)?.total;
  items[0].price=String(difference/100)+' €';assert.equal(total(),r.cap);
  items[0].price=String((difference+1)/100)+' €';assert.equal(total(),undefined);
  items[0].price='1 €';items[0].expired=true;assert.equal(total(),undefined);
 }
});
test('masquage, conflit et preuve des conditions',()=>{
 assert.ok(active(c,now));assert.ok(!active(c,now+100));assert.ok(!active(blank,now));
 assert.ok(!active({...c,validated:false},now));
 assert.match(issue(c,{...c,active:true,merchant:'carrefour',brandName:'Carrefour',id:'a',logo:'',amount:'10 €',primaryCtaHref:'/go/a'}),/Carrefour/);
 assert.ok(issue({...c,gift:'Cadeau'}));assert.ok(issue({...c,first:'FREE'}));
 assert.equal(issue({...c,gift:'Cadeau',threshold:'30 €',exclusions:'Lots',stacking:'Oui',first:'FREE'}),'');
});
test('API privée, validation, conservation de preuve, expiration',async()=>{
 const store=new Map<string,string>();
 const env={ADMIN_PASSWORD:'test',ADMIN_SESSION_SECRET:'test-local',GITHUB_TOKEN:'',PROZIS_CAMPAIGNS:{get:async(k:string)=>store.get(k)??null,put:async(k:string,v:string)=>{store.set(k,v)}}};
 const url='https://example.test/api/prozis';
 const cookie=(await createSessionCookie(env)).split(';')[0];
 const post=(body:unknown,token=cookie)=>handle(new Request(url,{method:'POST',headers:{cookie:token,'Content-Type':'application/json'},body:JSON.stringify(body)}),env,now);
 assert.equal((await handle(new Request(url+'?admin'),env)).status,401);
 assert.equal((await post(c,'')).status,401);assert.equal((await post(c)).status,400);
 assert.equal((await post({...c,proof:'confidentiel'})).status,200);
 assert.equal((await post({...c,proof:'deux',startsAt:new Date(now).toISOString()})).status,409);
 const response=await handle(new Request(url),env,now);
 assert.deepEqual(await response.json(),c);assert.equal(store.size,2);
 assert.deepEqual(await (await handle(new Request(url),env,now+100)).json(),blank);
});
test('attribution exacte, copies, 7/30 jours et réimport',()=>{
 assert.ok(prozisHost('https://www.prozis.com/fr'));assert.ok(!prozisHost('prozis.com.example.org'));
 const aliases=new Set(aliasesFor({xyz:{url:'https://prozis.com/x'},abc:'https://example.org'}));
 const csv=readCsv('date,page_path,affiliate_slug,clicks,event_name\n2026-12-13,/article/a,/go/xyz,23,affiliate_click\n2026-12-06,/article/b,xyz,6,affiliate_click\n2026-12-13,/article/a,xyz,2,promo_code_copy\n2026-12-13,/article/b,abc,52,affiliate_click');
 const a=report([...csv,...csv],aliases,day,7);
 assert.deepEqual(a.pages,[['/article/a',{clicks:23,copies:2}]]);
 assert.equal(report(csv,aliases,day,30).pages.length,2);
 assert.deepEqual(report([],aliases,day,7).sales,[]);assert.equal(a.reviews.length,0);
});
test('aucune commission estimée ni vente attribuée à une page',()=>{
 const rows=readCsv('date,network,orders,sales_eur,commission_eur,status\n2026-12-13,Prozis,2,20,1.50,approved\n2026-12-13,Prozis,1,7,0.42,pending\n2026-12-13,Prozis,1,4,0.21,');
 const r=report([...rows,...rows],new Set(),day,7);
 assert.deepEqual(r.sales.map(x=>x[1].fee),[150,42,21]);assert.equal(r.pages.length,0);
});
