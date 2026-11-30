import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyProfile, fresh, readList, totals, recommend, type Gift } from '../src/lib/gift-engine';
import { giftPilot, researchBrief } from '../src/lib/gift-pilot';
import { diverseGifts, counted } from '../src/lib/gift-diversity';
import { reviewPolicy } from '../src/lib/gift-freshness';
import { dueMonitoringBatch } from '../src/lib/gift-monitoring';
import { giftContext } from '../src/lib/gift-context';
import { readGiftMetrics, searchFacets } from '../src/lib/gift-metrics';
const now = Date.parse('2026-11-30T12:00:00+01:00');
const gift: Gift = {id:'clarins',title:'Clarins coffret beauté',description:'',brand:'Clarins',merchant:'Clarins',price:19.99,reference:30,referenceKind:'Prix conseillé',checked:'2026-11-30',published:'2026-11-30',interests:['Beauté'],audiences:[],occasions:['Noël'],minAge:null,adultOnly:false,image:'/images/test.jpg',alt:'Coffret',href:'/article/clarins',go:'/go/clarins'};
test('merchant review deadlines differ, never revive old or expired offers',()=>{
 assert.equal(reviewPolicy('Amazon').hours,24);assert.equal(reviewPolicy('https://www.cdiscount.com').hours,48);assert.equal(reviewPolicy('Clarins').hours,168);
 assert(!fresh({...gift,merchant:'Amazon',checked:'2026-11-29'},now));assert(fresh({...gift,merchant:'Clarins',checked:'2026-11-29'},now));assert(!fresh({...gift,ends:'2026-11-29'},now));assert(!fresh({...gift,checked:null},now));assert(!fresh({...gift,checked:'2026-12-01'},now));
});
test('coverage tracks strict budgets, unknown prices, occasions and missing licences honestly',()=>{
 const p=giftPilot([gift,{...gift,id:'exact',price:20},{...gift,id:'unknown',price:null},{...gift,id:'old',checked:'2026-01-01'}],now);
 assert.equal(p.rows.find(r=>r.id==='brand-budget-Clarins-20')?.count,1);assert.equal(p.rows.find(r=>r.id==='brand-budget-Clarins-20')?.missing,4);
 assert.equal(p.rows.find(r=>r.id==='occasion-Noël')?.count,3);assert.equal(p.rows.find(r=>r.id==='licence-Stitch')?.count,0);assert(p.review.some(r=>r.id==='old'&&!r.retained));
 assert.match(researchBrief(p.rows[0]),/pas une offre confirmée/);
});
test('grouped briefs require relevant products, not misleading brand counts',()=>{
 const report=giftPilot([{...gift,title:'Rituals savon',brand:'Rituals'},{...gift,id:'vtech',title:'VTech jouet',brand:'VTech',minAge:8,interests:['Jouets']}],now);
 assert.equal(report.rows.find(r=>r.id==='rituals-box')?.count,0);assert.equal(report.rows.find(r=>r.id==='vtech-baby')?.count,0);
});
test('diversity keeps constraints and favours different merchants, brands and universes',()=>{
 const repeated=Array.from({length:12},(_,i)=>({...gift,id:'same-'+i,title:'Clarins coffret beauté soin '+i}));
 const alt={...gift,id:'lego',title:'LEGO voiture',brand:'LEGO',merchant:'Carrefour',interests:['Jouets'] as Gift['interests']};
 const varied=diverseGifts([...repeated,alt],6);assert(varied.some(g=>g.id==='lego'));assert.equal(new Set(varied.map(g=>g.id)).size,6);assert(varied.every(g=>[...repeated,alt].includes(g)));
 assert.equal(counted(1,'idée'),'1 idée');assert.equal(counted(1,'an'),'1 an');assert.equal(counted(2,'idée'),'2 idées');
});
test('monitoring only checks due rows and respects per-merchant frequency without starvation',()=>{
 const recent=now-30*3600000;const rows=[{slug:'amazon',reviewHours:24},{slug:'clarins',reviewHours:168},{slug:'never',reviewHours:48}];
 assert.deepEqual(dueMonitoringBatch(rows,{amazon:recent,clarins:recent},now).map(r=>r.slug),['never','amazon']);
 assert.deepEqual(dueMonitoringBatch(rows,{amazon:now,clarins:now,never:now},now),[]);
});
test('contextual links target relevant active articles without household or expired offers',()=>{
 const meta={category:'bon-plan',title:'Clarins coffret',description:'',tags:['Beauté']};assert.match(giftContext(meta,false)!.href,/univers=Beaut/);assert.equal(giftContext(meta,true),null);assert.equal(giftContext({...meta,title:'Asp irateur'.replace(' ',''),tags:[]},false),null);assert.equal(giftContext({...meta,category:'concours'},false),null);
});
test('telemetry facets never include a free search, names, list content or precise age',()=>{
 const profile={...emptyProfile,brands:['Clarins'],age:'16',budget:'29.99'};const facets=searchFacets(profile,0,true);assert.equal(facets.budget_band,'10-30');assert.equal(facets.result_band,'0');assert(!JSON.stringify(facets).includes('16'));assert(!('query' in facets));
 assert.throws(()=>readGiftMetrics('{"start":"bad","rows":[]}'));assert.throws(()=>readGiftMetrics(JSON.stringify({start:'2026-11-01',end:'2026-11-30',rows:[{event:'raw_query',dimension:'email@example.com',count:1}]})));
 assert.equal(readGiftMetrics(JSON.stringify({start:'2026-11-01',end:'2026-11-30',rows:[{event:'gift_collection',dimension:'licence-Stitch',count:4}]})).rows[0].count,4);
});
test('saved lists survive serialization, money uses cents and alternatives do not inflate budget',()=>{
 const item={giftId:gift.id,title:gift.title,image:gift.image,href:gift.href,estimate:.1,reference:30,checked:gift.checked,selected:true,bought:true,spent:.1};
 const data={version:1,people:[{id:'test',name:'Local only',budget:.1,items:[item,{...item,giftId:'two',estimate:.2,spent:.2},{...item,giftId:'alt',selected:false,bought:false}]}]};
 const list=readList(JSON.stringify(data));assert.equal(list.people[0].items.length,3);assert.equal(totals(list).spent,.3);assert.equal(totals(list).planned,.3);
});
test('optional statistics require consent, honour privacy signals and strip unapproved fields',async()=>{
 const {trackGift,GIFT_METRICS_KEY}=await import('../src/lib/gift-metrics');
 const original=Object.fromEntries(['window','navigator','localStorage'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
 const calls:unknown[][]=[];let choice='no';let dnt='0';
 try {
  Object.defineProperty(globalThis,'window',{configurable:true,value:{gtag:(...args:unknown[])=>calls.push(args)}});
  Object.defineProperty(globalThis,'navigator',{configurable:true,get:()=>({doNotTrack:dnt})});
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:(key:string)=>key===GIFT_METRICS_KEY?choice:null}});
  trackGift('search',{brand:'Clarins',query:'Prénom privé',age:'16'});assert.equal(calls.length,0);
  choice='yes';trackGift('search',{brand:'Clarins',query:'Prénom privé',age:'16'});assert.deepEqual(calls[0],['event','gift_search',{brand:'Clarins'}]);
  dnt='1';trackGift('search');assert.equal(calls.length,1);
 } finally {for(const [key,descriptor] of Object.entries(original)){if(descriptor)Object.defineProperty(globalThis,key,descriptor);else Reflect.deleteProperty(globalThis,key);}}
});

test('robot de piscine stays excluded even with a strong gift claim and discount',()=>{const robot={...gift,id:'robot',title:'Robot de piscine coffret cadeau',price:1,reference:999};assert.equal(recommend([robot],emptyProfile,now).length,0);assert.equal(recommend([robot],{...emptyProfile,allowPractical:true},now).length,1);});

test('similar calendar products do not crowd out other real gifts in a showcase',()=>{const calendars=Array.from({length:7},(_,i)=>({...gift,id:'cal-'+i,brand:'Brand '+i,title:'Calendrier de l Avent soins '+i}));const toy={...gift,id:'toy',title:'Peluche ours',brand:'Jouet',merchant:'Autre',interests:['Jouets'] as Gift['interests']};assert(diverseGifts([...calendars,toy],3).some(g=>g.id==='toy'));});
