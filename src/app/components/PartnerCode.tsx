'use client';
import {useState} from 'react';
import {measurementAllowed} from '@/lib/gift-metrics';
import styles from './prozis.module.css';

export default function PartnerCode({code,id,place,merchant}:{merchant:string;code:string;id:string;place:string}){
 const [state,set]=useState('');
 async function copy(){
  try{await navigator.clipboard.writeText(code)}
  catch{set('Sélectionnez le code ci-dessous pour le copier manuellement.');return}
  set('Code copié');
  if(measurementAllowed()&&!['localhost','127.0.0.1'].includes(location.hostname))
   window.gtag?.('event','promo_code_copy',{merchant,promo_code:code,campaign_id:id,click_location:place,page_path:location.pathname});
 }
 return <div><div className={styles.code}><strong>{code}</strong><button type="button" aria-label={'Copier le code '+code} onClick={copy}>Copier le code</button></div>
 <div role="status">{state}</div>{state.startsWith('Sélectionnez')&&<input readOnly aria-label="Code à copier" value={code} onFocus={e=>e.target.select()}/>}</div>
}
