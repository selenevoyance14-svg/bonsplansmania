'use client';
import {useEffect,useState} from 'react';
import {Offer} from '@/app/components/ProzisOffer';
import {blank,issue,money,type Campaign} from '@/lib/prozis';
import {clicksHeader,salesHeader,readCsv,report,type Row} from '@/lib/prozis-revenue';
import css from './panel.module.css';
const none='Données non disponibles';
const fmt=(n:number|null)=>n===null?none:money(n);
const paris=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Paris'});
const endpoint='/api/prozis?admin=1';
const fields=[['title','Accroche'],['conditions','Conditions de la remise'],['first','Code avant BONSMANIA, si cumul confirmé'],['stacking','Conditions de cumul'],['gift','Produit offert'],['threshold','Seuil du cadeau'],['exclusions','Exclusions']] as const;
function example(){
 const date=paris();
 return [32,28,21].map((n,i)=>({date,page_path:'/article/exemple-'+(i+1),merchant:'Prozis',click_location:'fiche',campaign_id:'démo',clicks:String(n),copies:String(i+1)}));
}
export default function Panel({aliases}:{aliases:string[]}){
 const [access,setAccess]=useState(''),[c,set]=useState<Campaign>(blank),[proof,proofSet]=useState(''),[msg,notify]=useState(''),[data,load]=useState<Row[]>([]),[error,warn]=useState('');
 useEffect(()=>{
  let closed=false;
  async function check(){
   if(process.env.NODE_ENV==='development'&&['localhost','127.0.0.1'].includes(location.hostname)&&location.search==='?apercu=demo'){
    setAccess('demo');load(example());return;
   }
   try{
    const r=await fetch(endpoint,{cache:'no-store'});
    const result=await r.json();
    if(closed)return;
    if(r.ok||(r.status===503&&result.authenticated===true)){setAccess('admin');set(result.campaign||blank);notify(result.error|| (result.checked?'Dernier contrôle · '+result.checked:''));return}
   }catch{}
   if(!closed){setAccess('off');load([]);set(blank);proofSet('')}
  }
  void check();
  const timer=setInterval(()=>{if(location.search!=='?apercu=demo'||process.env.NODE_ENV!=='development')fetch('/api/admin/session',{cache:'no-store'}).then(r=>r.json()).then(v=>{if(!v.authenticated)location.reload()}).catch(()=>location.reload())},60000);
  return ()=>{closed=true;clearInterval(timer)}
 },[]);
 if(!access||access==='off')return <main className={css.page}><h1>Prozis · Administration</h1><a href="/administration/bons-plans">Se connecter dans le cockpit</a></main>;
 const demo=access==='demo';
 async function save(){
  if(demo)return;
  try{
   const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...c,proof})});
   const result=await r.json();
   notify(r.ok?'Enregistré le '+result.checked:result.error);
  }catch{notify('Enregistrement impossible.')}
 }
 return <main className={css.page}><h1>Prozis · Pilotage</h1>
 {demo&&<p><b>Démonstration locale · chiffres fictifs, aucune sauvegarde.</b></p>}
 <section><h2>Emplacement partenaire</h2>
 <div className={css.grid}>
 <label>Position<select value={c.position} onChange={e=>set({...c,position:e.target.value as Campaign['position'],validated:false})}><option value="hidden">Masqué</option><option value="after">Après les six offres principales</option><option value="top">En haut · exceptionnel</option></select></label>
 {(['startsAt','endsAt'] as const).map(k=><label key={k}>{k==='startsAt'?'Début':'Fin'} · heure de votre appareil<input type="datetime-local" value={c[k]?new Date(Date.parse(c[k])-new Date(c[k]).getTimezoneOffset()*60000).toISOString().slice(0,16):''} onChange={e=>set({...c,[k]:e.target.value?new Date(e.target.value).toISOString():'',validated:false})}/></label>)}
 {fields.map(([k,label])=><label key={k}>{label}<input maxLength={350} value={c[k]} onChange={e=>set({...c,[k]:e.target.value,validated:false})}/></label>)}
 <label>Preuve privée du contrôle du panier<input value={proof} onChange={e=>proofSet(e.target.value)}/></label></div>
 <h3>Aperçu · hors ligne</h3><Offer campaign={c} place="preview" preview/>
 <label><input type="checkbox" checked={c.validated} onChange={e=>set({...c,validated:e.target.checked})}/> J’ai vérifié le panier, les codes, les cadeaux et les dates.</label>
 <p role="status">{issue(c)||msg}</p>
 <button disabled={demo||!!issue(c)||(c.position!=='hidden'&&!proof.trim())} onClick={save}>Enregistrer la campagne</button>
 </section>
 <section><h2>Résultats Prozis</h2>
 <p>Choisissez les deux CSV ensemble. Chaque import remplace la vue précédente. Les fichiers restent dans cet onglet.</p>
 {!demo&&<input type="file" accept=".csv" multiple onChange={async e=>{
  const files=Array.from(e.target.files||[]);e.target.value='';
  try{const rows=await Promise.all(files.map(async f=>readCsv(await f.text())));load(rows.flat());warn('')}catch{warn('CSV invalide. Les résultats précédents sont conservés.')}
 }}/>}<p role="alert">{error}</p>
 <details><summary>Modèles CSV et colonnes attendues</summary>{[clicksHeader,salesHeader].map((h,i)=>{
  const name=i?'affiliate-commissions.csv':'ga4-affiliate-clicks.csv';
  return <p key={name}><a href={'data:text/csv;charset=utf-8,'+encodeURIComponent(h+'\n')} download={name}>{name}</a><br/><code>{h}</code></p>
 })}<p>Dates AAAA-MM-JJ. Pour les copies, event_name = promo_code_copy et copies = nombre. Pour les clics, event_name = affiliate_click. Précisez merchant = Prozis ou le réseau Prozis, status = approved ou pending. Sans statut, les montants restent séparés. Utilisez des identifiants uniques pour distinguer deux transactions similaires.</p></details>
 </section>
 {([7,30] as const).map(days=>{
  const r=report(data,new Set(aliases),paris(),days);
  return <section key={days}><h2>{days} jours · du {r.start} au {r.day}</h2>
  {([['Pages',r.pages],['Emplacements et campagnes',r.placements]] as const).map(([label,rows])=><div key={label}><h3>{label}</h3>{rows.length?rows.map(([k,v])=><p key={k}><b>{k}</b> · Clics {v.clicks??none} · Copies {v.copies??none}</p>):none}</div>)}
  <h3>Ventes et commissions</h3>{r.sales.length?r.sales.map(([key,v])=><p key={key}><b>{key}</b> · Commandes {v.orders??none} · Ventes {fmt(v.sales)} · Commissions {fmt(v.fee)}</p>):none}
  <h3>Articles à vérifier</h3>{r.reviews.length?r.reviews.map(([key,v])=><p key={key}>{key} · {v.clicks} clics, vérifier en priorité le prix et les conditions.</p>):'Mesures insuffisantes pour proposer trois articles.'}
  </section>
 })}</main>
}
