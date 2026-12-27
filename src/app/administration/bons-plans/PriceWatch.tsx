"use client";
import {useEffect,useState,useRef} from "react";
import {customOffer,watchLimit,watchState,type WatchData} from "@/lib/price-watch";
import {currentEntry,norm,type Entries,type TriageOffer} from "@/lib/offer-triage";
import {euros} from "@/lib/merchant-check";
import s from "./watch.module.css";

const endpoint="/api/admin/merchant-daily?watch=1";
const date=new Intl.DateTimeFormat("fr-FR",{timeZone:"Europe/Paris",day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"});
const tabs=["Tout","Baisses ≥ 25 %","Retours en stock","À vérifier","Sans article"];
type Props={offers:TriageOffer[];amazon:()=>void;expired:()=>void};
export default function PriceWatch({offers,amazon,expired}:Props){
  const [data,setData]=useState<WatchData>();
  const [entries,restore]=useState<Entries>({});
  const [now,tick]=useState(Date.now);
  const [busy,setBusy]=useState(true);
  const [error,warn]=useState("");
  const [notice,inform]=useState("");
  const [tab,choose]=useState(0);
  const [merchant,store]=useState("");
  const [query,search]=useState("");
  const [limit,more]=useState(25);
  const logout=useRef(expired);
  useEffect(()=>{logout.current=expired},[expired]);
  async function load(signal?:AbortSignal){
    setBusy(true);warn("");inform("");
    try{
      const res=await fetch(endpoint,{cache:"no-store",signal});
      if(res.status===401)return logout.current();
      if(!res.ok)throw Error();
      const payload=await res.json();
      if(!payload.history||!Array.isArray(payload.watches))throw Error();
      if(!signal?.aborted){setData(payload);tick(Date.now())}
    }catch{if(!signal?.aborted){setData(undefined);warn("Relevé indisponible. Réessaie dans quelques minutes.")}}
    finally{if(!signal?.aborted)setBusy(false)}
  }
  useEffect(()=>{
    const abort=new AbortController();
    function sync(){
      try{restore(JSON.parse(localStorage.getItem("bpm:hors-amazon:v1:admin")||"{}")||{})}
      catch{restore({})}
    }
    sync();
    window.addEventListener("storage",sync);
    void load(abort.signal);
    const timer=setInterval(()=>tick(Date.now()),60000);
    return ()=>{abort.abort();clearInterval(timer);window.removeEventListener("storage",sync)};
  },[]);
  function select(index:number){choose(index);store("");search("");more(25)}
  async function change(method:"PUT"|"DELETE",fields:object){
    if(!data||busy)return;
    warn("");inform("");setBusy(true);
    try{
      const res=await fetch(endpoint,{method,headers:{"Content-Type":"application/json"},
        body:JSON.stringify({...fields,revision:data.watches.map(w=>w.slug).join(",")})});
      if(res.status===401)return logout.current();
      const result=await res.json();
      if(!res.ok||!result.watches){warn(result.error||"Modification impossible.");return}
      setData({...data,watches:result.watches});
      select(4);
      inform(method==="PUT"?"Produit ajouté. Premier essai au prochain relevé quotidien.":"Suivi retiré.");
      return true;
    }catch{warn("Enregistrement non confirmé. Actualise la liste.")}
    finally{setBusy(false)}
  }
  const custom=new Map(data?.watches.map(w=>[w.slug,w]));
  const rows=[...offers,...(data?.watches??[]).map(customOffer)].flatMap(item=>{
    if(currentEntry(item,entries[item.slug],now)?.action==="archived")return [];
    const state=watchState(item,data?.report?.scans[item.slug],data?.history[item.slug],now);
    if(!state)return [];
    const watch=custom.get(item.slug);
    return [{...state,item,watch,flags:[true,state.drop,state.back,!state.current,!!watch]}];
  }).sort((a,b)=>Number(b.drop)-Number(a.drop)||Number(b.back)-Number(a.back)||Number(!!b.current)-Number(!!a.current)||a.item.title.localeCompare(b.item.title,"fr"));
  const shown=rows.filter(r=>r.flags[tab]&&(!merchant||merchant===r.item.merchant)&&norm(r.item.merchant+" "+r.item.title).includes(norm(query)));
  const last=data?.report?.finishedAt;
  return <section className={s.panel}>
    <div className={s.line}>
      <div><h2>Mes produits hors Amazon</h2>
        <p>{last?"Dernier bilan le "+date.format(Date.parse(last))+" (Paris)":busy?"Chargement…":"En attente du premier bilan"}</p></div>
      <button onClick={()=>load()} disabled={busy}>Actualiser le bilan</button>
      <button onClick={amazon}>Baisses Amazon ↗</button>
    </div>
    <p>Relevé quotidien des fiches compatibles. Les alertes comparent les deux derniers prix disponibles sur 30 jours. Vérifie le vendeur et les conditions avant de publier.</p>
    {error&&<p role="alert">{error}</p>}
    {notice&&<p role="status">{notice}</p>}
    {data&&<>
      <details className={s.add}><summary>+ Ajouter un produit sans article ({custom.size}/{watchLimit})</summary>
        <p>Copie le nom complet et le lien public de la fiche marchand, sans code ni lien court. Les prix réservés au panier restent à vérifier.</p>
        <form className={s.line} onSubmit={async e=>{
          e.preventDefault();const form=e.currentTarget;
          if(await change("PUT",Object.fromEntries(new FormData(form))))form.reset();
        }}>
          <input required name="title" aria-label="Nom du produit" minLength={4} maxLength={150} placeholder="Marque, modèle et variante"/>
          <input type="url" required name="url" maxLength={1800} aria-label="Lien du produit" placeholder="https://www…"/>
          <button disabled={busy||custom.size>=watchLimit}>Ajouter au suivi</button>
        </form>
      </details>
      <div className={s.line}>{tabs.map((label,i)=><button key={label} aria-pressed={tab===i} onClick={()=>select(i)}>{label} · {rows.filter(r=>r.flags[i]).length}</button>)}</div>
      <div className={s.line}>
        <input type="search" aria-label="Rechercher un produit" placeholder="Produit, référence…" value={query} onChange={e=>{search(e.target.value);more(25)}}/>
        <select aria-label="Marchand" value={merchant} onChange={e=>{store(e.target.value);more(25)}}>
          <option value="">Tous les marchands</option>
          {[...new Set(rows.map(r=>r.item.merchant))].sort().map(m=><option key={m}>{m}</option>)}
        </select>
      </div>
      {!shown.length&&<p>Aucun produit dans cette vue.</p>}
      {shown.slice(0,limit).map(({item,current,points,before,drop,back,watch,read})=>
        <article className={s.card} key={item.slug}>
          <div className={s.line}>
            <div ><small>{item.merchant}{watch?" · Sans article":""}</small>
              <h3><a target="_blank" rel="noopener noreferrer" href={watch?.url??"/article/"+item.slug}>{item.title} ↗</a></h3></div>
            <div>
              {current?.cents&&before?.cents&&before.cents!==current.cents?<span>Précédent · {euros(before.cents)} → </span>:null}
              <strong>{current?.out?"Rupture signalée":current?.cents?euros(current.cents):"À vérifier"}</strong>
              {drop&&before?.cents&&current?.cents?<b> −{Math.floor(100*(before.cents-current.cents)/before.cents)} %</b>:null}
              {back&&<b> Retour en stock</b>}
            </div>
          </div>
          <p>{current?date.format(current.time):!read?"Aucun relevé récent":read.inaccessible||read.deferred?read.message:"Référence, prix ou disponibilité à confirmer."}</p>
          {points.length>0&&<details><summary>Historique sur 30 jours · {points.length} relevé(s)</summary>
            {[...points].reverse().map(p=><p key={p.time}>{date.format(p.time)} · {p.cents?euros(p.cents):"Rupture signalée"}</p>)}
          </details>}
          {watch&&<button disabled={busy} onClick={()=>{if(confirm("Retirer ce produit du suivi ?"))void change("DELETE",{slug:item.slug})}}>Retirer du suivi</button>}
        </article>)}
      {shown.length>limit&&<button onClick={()=>more(limit+25)}>Voir la suite ({shown.length-limit})</button>}
    </>}
  </section>;
}
