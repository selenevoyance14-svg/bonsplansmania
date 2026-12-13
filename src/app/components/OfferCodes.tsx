"use client";
import { measurementAllowed } from "@/lib/gift-metrics";
import {useState} from "react";
function CopyCode({code}:{code:string}) {
  const [message,setMessage] = useState("");
  async function copy() {
    try { await navigator.clipboard.writeText(code); }
    catch { setMessage("Copie manuelle nécessaire"); return; }
    setMessage(code + " copié");
    if(measurementAllowed()) window.gtag?.("event","promo_code_copy",{merchant:"Prozis",promo_code:code,click_location:"article_conditions"});
  }
  return <li><button type="button" className="btn btn-primary" onClick={copy}>Copier {code}</button> <span role="status">{message}</span></li>;
}
export default function OfferCodes() {
  return <aside><strong>Exemple du 13 décembre 2026 chez Prozis</strong>
    <p>907 g Biscuits et Crème avec l’étiquette « Special Offer ». Le panier passait de 72,99 € à 29,20 € hors port. Vérifiez la validité et le cumul au panier, dans cet ordre.</p>
    <ol style={{display:"flex",gap:12,flexWrap:"wrap",listStylePosition:"inside"}}>{["FREE","BONSMANIA"].map(code=><CopyCode key={code} code={code}/>)}</ol>
  </aside>;
}
