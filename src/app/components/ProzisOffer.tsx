'use client';
import {useEffect,useState} from 'react';
import {active,blank,campaignId,shop,type Campaign} from '@/lib/prozis';
import {measurementAllowed} from '@/lib/gift-metrics';
import styles from './prozis.module.css';

function Copy({code,id,place}:{code:string;id:string;place:string}){
 const [state,set]=useState('');
 async function copy(){
  try{await navigator.clipboard.writeText(code)}
  catch{set('Sélectionnez le code ci-dessous pour le copier manuellement.');return}
  set('Code copié');
  if(measurementAllowed()&&!['localhost','127.0.0.1'].includes(location.hostname))
   window.gtag?.('event','promo_code_copy',{merchant:'Prozis',promo_code:code,campaign_id:id,click_location:place,page_path:location.pathname});
 }
 return <div><div className={styles.code}><strong>{code}</strong><button type="button" aria-label={'Copier le code '+code} onClick={copy}>Copier le code</button></div>
 <div role="status">{state}</div>{state.startsWith('Sélectionnez')&&<input readOnly aria-label="Code à copier" value={code} onFocus={e=>e.target.select()}/>}</div>
}
export function Offer({campaign:c,place,preview=false}:{campaign:Campaign;place:string;preview?:boolean}){
 const id=c.position==='hidden'?'prozis-boutique':campaignId(c);
 return <section className={styles.hero}>
 <div><b className={styles.kicker}>PROZIS · PARTENAIRE</b>
 <h2>{c.title||'Votre code Prozis'}</h2>
 <p>{c.conditions||'Ajoutez le code au panier et vérifiez le total avant de payer. Les avantages dépendent des produits choisis.'}</p>
 {c.gift&&<p><strong>Cadeau · {c.gift}</strong> — {c.threshold}. Exclusions · {c.exclusions}</p>}
 {c.first&&<p>Appliquez d’abord {c.first}, puis BONSMANIA.</p>}
 {c.stacking&&<p>Cumul · {c.stacking}</p>}
 {c.startsAt&&c.endsAt&&<p>Du {new Date(c.startsAt).toLocaleString('fr-FR',{timeZone:'Europe/Paris'})} au {new Date(c.endsAt).toLocaleString('fr-FR',{timeZone:'Europe/Paris'})} (Paris).</p>}
 <small>Lien affilié · Bons Plans Mania peut percevoir une commission sur vos achats.</small></div>
 <div className={styles.actions}>{[c.first,'BONSMANIA'].filter(Boolean).map(code=>preview?<strong key={code}>{code}</strong>:<Copy key={code} code={code} id={id} place={place}/>)}
 {preview?<span>Voir l’offre chez Prozis →</span>:<a data-affiliate-merchant="Prozis" data-campaign-id={id} data-affiliate-position={place} href={shop} rel="nofollow sponsored noopener" target="_blank">Voir l’offre chez Prozis →</a>}</div>
 </section>
}
export default function ProzisOffer({place='brand'}:{place?:'brand'|'top'|'after'}){
 const [c,set]=useState(blank);
 useEffect(()=>{
  if(process.env.NODE_ENV==='development'&&place!=='brand'&&new URLSearchParams(location.search).get('apercu')==='coupon')return;
  let closed=false,timer:number,sequence=0;
  async function load(){
   const call=++sequence;
   try{
    const r=await fetch('/api/prozis',{cache:'no-store'});
    const data:Campaign=r.ok?await r.json():blank;
    if(closed||sequence!==call)return;
    const now=Date.now();
    const visible=active(data,now);
    set(visible?data:blank);
    const next=Date.parse(visible?data.endsAt:data.startsAt)-now;
    if(next>0)timer=window.setTimeout(()=>{set(blank);void load()},Math.min(next,2147483000));
   }catch{if(!closed&&sequence===call)set(blank)}
  }
  function refresh(){clearTimeout(timer);set(blank);void load()}
  void load();window.addEventListener('pageshow',refresh);document.addEventListener('visibilitychange',refresh);
  return ()=>{closed=true;clearTimeout(timer);window.removeEventListener('pageshow',refresh);document.removeEventListener('visibilitychange',refresh)};
 },[place]);
 if(place!=='brand'&&c.position!==place)return null;
 return <div className={styles.wrap}><Offer key={campaignId(c)} campaign={c} place={'prozis_'+place}/></div>
}
