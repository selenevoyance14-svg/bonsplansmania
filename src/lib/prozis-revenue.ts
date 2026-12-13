export type Row=Record<string,string>;
export const clicksHeader='date,page_path,affiliate_slug,source_slug,click_location,affiliate_network,destination_hostname,clicks,event_name,copies,campaign_id,merchant,event_id';
export const salesHeader='date,network,orders,sales_eur,commission_eur,status,merchant,transaction_id';
export function prozisHost(value=''){
 try{return /(^|\.)prozis\.com$/i.test(new URL(value.includes('://')?value:'https://'+value).hostname)}
 catch{return false}
}
export function aliasesFor(entries:Record<string,string|{url:string}>){
 return Object.entries(entries).filter(([,v])=>prozisHost(typeof v==='string'?v:v.url)).map(([key])=>key);
}
export function readCsv(text:string){
 const lines=text.replace(/^\uFEFF/,'').trim().split(/\r?\n/);
 const delimiter=lines[0].includes(';')?';':',';
 const keys=lines[0].split(delimiter).map(s=>s.trim().replaceAll('"',''));
 if(!keys.includes('date')||!keys.some(k=>['clicks','copies','commission_eur','event_count'].includes(k)))throw Error('Colonnes non reconnues');
 return lines.slice(1).filter(Boolean).map(line=>{
  const cells:string[]=[];let quoted=false,s='';
  for(let i=0;i<line.length;i++){
   if(line[i]==='"'){
    if(quoted&&line[i+1]==='"'){s+='"';i++}else quoted=!quoted;
   }else if(!quoted&&line[i]===delimiter){cells.push(s.trim());s=''}else s+=line[i];
  }
  cells.push(s.trim());
  if(quoted||cells.length!==keys.length)throw Error('Ligne CSV incomplète');
  return Object.fromEntries(keys.map((k,i)=>[k,cells[i]])) as Row;
 });
}
export function isProzis(row:Row,aliases:Set<string>){
 const alias=(row.affiliate_slug||'').replace(/^\/go\//,'').split(/[?#]/)[0];
 return prozisHost(row.destination_hostname)||prozisHost(row.affiliate_slug)||aliases.has(alias)||
  [row.merchant,row.network,row.affiliate_network].some(v=>v?.toLowerCase()==='prozis')||
  (!row.merchant&&row.event_name==='promo_code_copy'&&row.page_path==='/marque/prozis');
}
function number(s:string,integer=false){
 if(!s||!(integer?/^\d+$/:/^\d+(?:[.,]\d{1,2})?$/).test(s))return null;
 const n=Number(s.replace(',','.'));
 return integer?n:Math.round(n*100);
}
type Stats={clicks:number|null;copies:number|null};
type Totals={orders:number|null;sales:number|null;fee:number|null};
function add<T extends object>(row:T,k:keyof T,v:number|null){
 if(v!==null)Object.assign(row,{[k]:Number(row[k]??0)+v});
}
export function report(data:Row[],aliases:Set<string>,day:string,days:7|30){
 const start=new Date(Date.parse(day)-(days-1)*86400000).toISOString().slice(0,10);
 const pages=new Map<string,Stats>(),placements=new Map<string,Stats>();
 const sales=new Map<string,Totals>();
 const unique=new Map<string,Row>();
 for(const r of data){
  const date=r.date?.replace(/^(\d{4})(\d\d)(\d\d)$/,'$1-$2-$3');
  if(!/^\d{4}-\d\d-\d\d$/.test(date)||date<start||date>day||!isProzis(r,aliases))continue;
  const id=r.transaction_id?'sale:'+r.transaction_id:r.event_id?'event:'+r.event_id:JSON.stringify(Object.entries(r).sort());
  if(!unique.has(id)||r.transaction_id)unique.set(id,r);
 }
 for(const r of unique.values()){
  if('commission_eur' in r){
   const state=(r.status||'').toLowerCase();
   if(['declined','rejected','refusée','annulée','cancelled'].includes(state))continue;
   const label=/^(approved|confirmed|validated|validée?s?|valides?|paid)$/.test(state)?'Validé':/^(pending|en attente|attente)$/.test(state)?'En attente':'Statut non communiqué';
   const level=r.merchant?'Marchand Prozis':'Réseau Prozis';
   const key=level+' · '+label;
   const v=sales.get(key)??{orders:null,sales:null,fee:null};
   add(v,'orders',number(r.orders,true));add(v,'sales',number(r.sales_eur));add(v,'fee',number(r.commission_eur));sales.set(key,v);
   continue;
  }
  if(r.event_name&&!['promo_code_copy','affiliate_click'].includes(r.event_name))continue;
  const page=(r.page_path|| (r.source_slug?'/article/'+r.source_slug:'')).split(/[?#]/)[0]||'Page non renseignée';
  const place=(r.click_location||'Emplacement inconnu')+' · '+(r.campaign_id||'Campagne non renseignée');
  const copy=r.event_name==='promo_code_copy';
  const clicks=copy?null:number(r.clicks||r.event_count,true);
  const copies=number(r.copies||(copy?r.event_count||r.clicks:''),true);
  if(clicks===null&&copies===null)continue;
  function record(map:Map<string,Stats>,key:string){
   const v=map.get(key)??{clicks:null,copies:null};
   add(v,'clicks',clicks);add(v,'copies',copies);map.set(key,v);
  }
  record(pages,page);record(placements,place);
 }
 const top=[...pages].sort((a,b)=>(b[1].clicks??-1)-(a[1].clicks??-1));
 const selected=top.filter(([p,v])=>p.startsWith('/article/')&&Number(v.clicks)>=20).slice(0,3);
 return {start,day,pages:top,placements:[...placements],sales:[...sales],reviews:selected.length===3?selected:[]};
}
