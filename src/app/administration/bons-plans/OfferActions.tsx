"use client";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { Archive, ArrowUpRight, Copy, ExternalLink, Flag, Search, X } from "lucide-react";
import { formatOfferEnd } from "@/lib/deal-archive";
import { codexBrief, codexLink, endBlock, endReasons, finalReason, isParticipation, reasonsFor, type EndAction, type EndReason } from "@/lib/offer-closure";
import { norm } from "@/lib/offer-triage";
import { readAdminResponse } from "@/lib/read-admin-response";
import type { CockpitDeal } from "./DealsCockpit";
import s from "./offer-actions.module.css";

type View = "end" | "codex";
type Report = { reason: EndReason; note: string; time: number; version: string };
type Reports = Record<string, Report>;
const storageKey = "bpm:signalements:v1";
const date = (time:number) => new Date(time).toLocaleDateString("fr-FR",{timeZone:"Europe/Paris"});
const localReasons = { stock: "Stock à revoir", link: "Lien à corriger", uncertain: "Fin à vérifier" };
const reportLabel = (reason:EndReason) => finalReason(reason) ? "Fin à vérifier" : localReasons[reason as keyof typeof localReasons];

function readReports():Reports {
  const data = JSON.parse(localStorage.getItem(storageKey) || "{}");
  if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error();
  return Object.fromEntries(Object.entries(data as Reports).filter(([slug,r]) =>
    /^[a-z0-9-]+$/.test(slug) && r && Object.hasOwn(endReasons,r.reason) && typeof r.note==="string" && Number.isFinite(r.time)));
}

export function useReports() {
  const [reports,set] = useState<Reports>({});
  const [error,warn] = useState("");
  useEffect(()=>{
    function refresh() {
      try { set(readReports()); warn(""); }
      catch { warn("Impossible de lire les signalements dans ce navigateur."); }
    }
    function sync(e:StorageEvent){ if(!e.key||e.key===storageKey)refresh(); }
    queueMicrotask(refresh);
    window.addEventListener("storage",sync);
    return ()=>window.removeEventListener("storage",sync);
  },[]);
  function save(slug:string,value?:Report,previous?:Report) {
    const next=readReports();
    if(JSON.stringify(previous)!==JSON.stringify(next[slug]))throw new Error("Signalement modifié ailleurs. Rouvre la fiche.");
    if(value)next[slug]=value;
    else delete next[slug];
    localStorage.setItem(storageKey,JSON.stringify(next));
    set(next);
    warn("");
  }
  return {reports,save,error};
}
type Controls = {open:(slug:string,view:View)=>void; reports: Reports};
export const ActionContext = createContext<Controls|null>(null);

export function OfferButtons({slug,disabled=false,archived=false}:{slug:string;disabled?:boolean;archived?:boolean}){
  const context=useContext(ActionContext);
  if(!context)return null;
  const report=context.reports[slug];
  return <div className={s.triggers}>
    {!archived&&<button type="button" disabled={disabled} onClick={()=>context.open(slug,"end")}><Archive size={16}/>Archiver ou signaler</button>}
    <button type="button" disabled={disabled} onClick={()=>context.open(slug,"codex")}><ArrowUpRight size={16}/>Consigne Codex</button>
    {!!report&&!archived&&<span><Flag size={14}/>{reportLabel(report.reason)}</span>}
  </div>;
}

const templates = {
  check:"Vérifie si l’offre est toujours valable et propose la correction nécessaire.",
  link:"Le lien semble mort. Cherche une nouvelle page officielle pour la même référence et vérifie le lien affilié avant de proposer un remplacement.",
  price:"Vérifie le prix avant et après réduction, la disponibilité, les codes et la livraison. Signale chaque écart dans le titre, le tableau et le texte.",
  end:"Vérifie si cette opération est définitivement terminée et donne-moi la source et la date. Une simple rupture ou un lien en erreur ne suffit pas.",
  stock:"Vérifie le stock de cette référence chez le marchand et précise si la rupture semble temporaire.",
};
function Directive({deal,reason,note}:{deal:CockpitDeal;reason?:EndReason;note:string}){
  const [text,write]=useState(reason==="link"?templates.link:reason==="stock"?templates.stock:reason||isParticipation(deal.category)?templates.end:templates.check);
  const [info,tell]=useState("");
  const message=codexBrief(deal,text);
  const field=useRef<HTMLTextAreaElement>(null);
  const link=codexLink(message);
  const usable=!!text.trim()&&link.length<7500;
  return <>
    <div className={s.quick}>{(["link","price","stock","end"] as const).filter(key=>!isParticipation(deal.category)||!["price","stock"].includes(key)).map(key=>
      <button key={key} type="button" onClick={()=>{write(templates[key]);tell("");}}>
        {{link:"Réparer le lien",price:"Prix avant / après",stock:"Vérifier le stock",end:"Vérifier la fin"}[key]}
      </button>)}</div>
    <label className={s.field}>Ta consigne
      <textarea rows={4} maxLength={1400} value={text} onChange={e=>{write(e.target.value);tell("");}}/>
    </label>
    {note.trim()&&!text.includes(note.trim())&&<button type="button" onClick={()=>{write((text+"\n"+note.trim()).trim());tell("");}}>Ajouter ma note à la consigne</button>}
    <p>Le lien de l’article et les consignes de relecture sont inclus. Retire toute donnée privée avant de l’ouvrir dans Codex.</p>
    <details><summary>Voir le message complet</summary><textarea ref={field} aria-label="Message complet" rows={7} readOnly value={message}/></details>
    <div className={s.actions}>
      <button type="button" disabled={!text.trim()} onClick={async()=>{
        try{await navigator.clipboard.writeText(message);tell("Consigne copiée. Colle-la dans la conversation de ton choix.");}
        catch{field.current!.closest("details")!.open=true;field.current?.select();tell("Copie la sélection avec ⌘ C ou Ctrl C.");}
      }}><Copy size={16}/>Copier</button>
      {usable&&<a href={link} rel="noreferrer" className={s.primary} onClick={()=>tell("Dans l’application, vérifie le projet Bons Plans Mania et clique sur Envoyer. Si rien ne s’ouvre, utilise Copier.")}>Ouvrir dans Codex <ArrowUpRight size={17}/></a>}
    </div>
    <p role="status">{info||(!usable&&text.trim()?"Message long. Utilise Copier.":"Ouvre une nouvelle conversation dans l’application de bureau. Tu choisis quand envoyer. Pour une conversation existante, utilise Copier.")}</p>
  </>;
}

type DialogProps={
  deal:CockpitDeal; start:View; saved?:Report; pending:boolean; broken:boolean; authenticated:boolean;
  close:()=>void; login:()=>void; loginForm:React.ReactNode; inOtherLot:()=>boolean; store:ReturnType<typeof useReports>["save"];
  done:(message:string,archive?:EndReason)=>void;
};
export function OfferDialog({deal,start,saved,pending,broken,authenticated,close,login,loginForm,inOtherLot,store,done}:DialogProps){
  const dialog=useRef<HTMLDialogElement>(null);
  const [previous]=useState(saved);
  const [view,change]=useState(start);
  const [reason,select]=useState<EndReason|undefined>(previous?.reason);
  const [note,edit]=useState(previous?.note||"");
  const [error,warn]=useState("");
  const [opened,visit]=useState(false);
  const [verified,verify]=useState(false);
  const [review,confirm]=useState(false);
  const [operation,wait]=useState<"publish"|"check"|null>(null);
  const [uncertain,setUncertain]=useState(false);
  const busy=!!operation;
  const sending=useRef(false);
  useEffect(()=>{
    const el=dialog.current!;
    el.showModal();
    return ()=>el.close();
  },[]);
  const blocker=pending?"Cette fiche est déjà dans ton lot. Termine ou retire sa modification avant de l’archiver.":endBlock(deal,new Date(),broken,reason);
  const editorial=reason==="editorial";
  const final=!!reason&&finalReason(reason);
  const source=deal.offerEndConfirmed?deal.offerEndSource:deal.hasLink?"/go/"+(deal.affiliateAlias||deal.slug):undefined;
  function record(clear=false){
    try{
      store(deal.slug,clear?undefined:{reason:reason!,note:note.trim(),time:Date.now(),version:deal.endVersion!},previous);
      done(clear?"Signalement retiré. La fiche reste inchangée.":"Enregistré dans Mes signalements. L’article reste en ligne.");
    }catch(e){warn(e instanceof Error&&e.message.startsWith("Signalement")?e.message:"Enregistrement impossible dans ce navigateur.");}
  }
  function finish(message:string) {
    if(previous){try{store(deal.slug,undefined,previous);}catch{ /* The publication has succeeded independently. */ }}
    done(message,reason);
  }
  function reconnect(){confirm(false);verify(false);login()}
  async function checkStatus(message=""){
    wait("check");warn("");
    try{
      const response=await fetch("/api/admin/deal-action?slug="+encodeURIComponent(deal.slug),{
        credentials:"same-origin",cache:"no-store",signal:AbortSignal.timeout(10000)
      });
      if(response.status===401){setUncertain(true);reconnect();return}
      const data=await readAdminResponse<{slug:string;archived:boolean;version:string}>(response);
      if(!response.ok||data.slug!==deal.slug||typeof data.archived!=="boolean")throw new Error();
      if(data.archived){finish("Archivage confirmé sur GitHub. La page publique peut prendre quelques minutes à se mettre à jour. Ton lot est inchangé.");return}
      const changed=data.version!==deal.endVersion;
      setUncertain(changed);
      warn(changed?"Cette fiche a été modifiée. Recharge le cockpit avant de continuer.":
        (message?message+" ":"")+"La fiche est encore active sur GitHub. Aucun nouvel envoi automatique.");
    }catch{
      setUncertain(true);
      warn("Statut inconnu. Tu peux fermer cette fenêtre ou vérifier à nouveau sans renvoyer l’archivage.");
    }finally{wait(null)}
  }
  async function archive(){
    if(!review||!verified||(!opened&&!editorial)||!final||!reason||blocker||busy||sending.current||uncertain||!authenticated)return;
    try{
      if(inOtherLot()){warn("Cette fiche a été ajoutée au lot dans un autre onglet. Recharge le cockpit.");return}
    }catch{warn("Vérification du lot impossible. Archivage suspendu.");return}
    sending.current=true;
    wait("publish");warn("");
    try{
      const proof={version:deal.endVersion!,verifiedAt:new Date().toISOString()};
      const closure:EndAction=reason==="editorial"
        ? {...proof,reason,source:"editorial",confirmedWithdrawal:true}
        : {...proof,reason,source:deal.offerEndConfirmed?"document":"destination",confirmedSource:true};
      const response=await fetch("/api/admin/deal-action",{method:"POST",credentials:"same-origin",cache:"no-store",
        signal:AbortSignal.timeout(26000),headers:{"Content-Type":"application/json"},
        body:JSON.stringify({confirmed:true,changes:[{slug:deal.slug,action:"archive",closure}]})});
      if(response.status===401){reconnect();return;}
      const data=await readAdminResponse<{ok?:boolean;error?:string;count?:number;commit?:string}>(response);
      if(!response.ok||data.ok!==true||data.count!==1||!data.commit){
        await checkStatus(data.error||"Envoi non confirmé.");return;
      }
      finish("Archivage confirmé sur GitHub ("+data.commit+"). Mise en ligne en cours. Ton lot est inchangé.");
    }catch{
      await checkStatus("Le serveur n’a pas confirmé l’envoi.");
    }finally{sending.current=false;wait(null)}
  }
  return <dialog ref={dialog} className={s.dialog} aria-labelledby="offer-action-title" onCancel={e=>{e.preventDefault();if(!busy)close();}}>
    <div className={s.top}>
      <h2 id="offer-action-title">{review?"Confirmer l’archivage":view==="end"?"Archiver ou signaler":"Consigne pour Codex"}</h2>
      <button type="button" aria-label="Fermer" disabled={busy} onClick={close}><X size={20}/></button>
    </div>
    <a className={s.title} href={"/article/"+deal.slug} target="_blank" rel="noopener">{deal.title} <ExternalLink size={15}/></a>
    {view==="codex"?<><Directive deal={deal} reason={reason} note={note}/>{start==="end"&&<button onClick={()=>change("end")}>Retour au motif</button>}</>:review?
      <>
        <p><strong>{endReasons[reason!]}</strong></p>
        <p>Seul cet article sera archivé. Il gardera son adresse avec une mention de fin. Son prix et sa date de publication resteront inchangés. Ton lot en attente reste séparé.</p>
        <p>Le motif et la date de contrôle seront enregistrés avec l’article. Ta note privée restera en dehors du site.</p>
        <div className={s.actions}>
          <button type="button" disabled={busy} onClick={()=>{confirm(false);warn("");}}>Retour</button>
          <button type="button" disabled={busy} onClick={()=>checkStatus()}>Vérifier le statut</button>
          <button type="button" className={s.primary} disabled={busy||!!blocker||uncertain} onClick={archive}>{operation==="publish"?"Envoi…":"Confirmer l’archivage"}</button>
        </div>
        {busy&&<p role="status">{operation==="publish"?"Envoi à GitHub. Sans réponse sous 26 secondes, le cockpit vérifiera automatiquement la fiche.":"Vérification du statut sur GitHub. Aucun nouvel envoi."}</p>}
        {blocker&&<p role="alert">{blocker}</p>}
      </>:<>
      {previous&&<p>Signalement du {date(previous.time)}{previous.version!==deal.endVersion?" · La fiche a changé depuis. Vérifie-la à nouveau.":""}</p>}
      <fieldset><legend>Que s’est-il passé ?</legend><div className={s.choices}>
        {reasonsFor(deal.category).map(r=><label key={r} className={reason===r?s.selected:""}>
          <input type="radio" name="end-reason" value={r} checked={reason===r} onChange={()=>{select(r);verify(false);visit(false);warn("");}}/>{r==="editorial"?"Je décide d’archiver cette offre":endReasons[r]}
        </label>)}
      </div></fieldset>
      {reason&&<div className={s.notice}>
        {final?(blocker||(editorial?"Tu peux retirer cette offre avant la date annoncée. La date reste inchangée et le retrait sera enregistré comme ta décision.":"Confirme uniquement une fin définitive annoncée par le marchand ou l’organisateur.")):
          reason==="stock"?"L’article reste en ligne. Tu le retrouveras dans Mes signalements pour vérifier le retour du produit.":
          reason==="link"?"Garde l’article en ligne et demande à Codex de chercher le bon lien.":"L’article reste en ligne jusqu’à ta vérification."}
        {deal.endDate&&<p>Fin indiquée le {formatOfferEnd(deal.endDate)}</p>}
        {blocker&&final&&!pending&&!editorial&&reasonsFor(deal.category).includes("editorial")&&<p>Pour la retirer du site sur ta décision, choisis « Je décide d’archiver cette offre ».</p>}
      </div>}
      {reason&&!editorial&&<label className={s.field}>Note privée facultative
        <textarea value={note} rows={2} placeholder="Ce que tu as constaté…" maxLength={480} onChange={e=>edit(e.target.value)}/>
      </label>}
      {editorial&&!blocker&&<div className={s.proof}>
        <label><input type="checkbox" checked={verified} onChange={e=>verify(e.target.checked)}/>Je retire cette offre des bons plans actifs. Elle restera consultable dans les archives.</label>
      </div>}
      {final&&!editorial&&!blocker&&source&&<div className={s.proof}>
        <a href={source} rel="noopener nofollow sponsored noreferrer" target="_blank" onClick={()=>visit(true)}>Vérifier la source <ExternalLink size={16}/></a>
        <label><input type="checkbox" checked={verified} disabled={!opened} onChange={e=>verify(e.target.checked)}/>J’ai consulté cette page et constaté la fin définitive. Une rupture ou un lien inaccessible ne suffit pas.</label>
      </div>}
      <div className={s.actions}>
        {previous&&<button onClick={()=>record(true)}>Retirer le signalement</button>}
        {reason&&<button onClick={()=>{warn("");change("codex");}}>Consigne Codex</button>}
        {reason&&!editorial&&<button className={final&&!blocker?"":s.primary} onClick={()=>record()}>Garder à vérifier</button>}
        {final&&!blocker&&(authenticated?<button className={s.primary} disabled={!verified} onClick={()=>{warn("");confirm(true);}}>Revoir avant archivage</button>:!loginForm&&<button className={s.primary} onClick={login}>Se connecter pour archiver</button>)}
      </div>
      {final&&!blocker&&!authenticated&&loginForm}
      {!editorial&&<p>Les signalements restent dans ce navigateur. Aucune publication en cliquant sur « Garder à vérifier ».</p>}
    </>}
    {error&&<p role="alert">{error}</p>}
  </dialog>;
}

export function AttentionList({items,events}:{items:CockpitDeal[];events:boolean}){
  const [query,search]=useState("");
  const [filter,choose]=useState("");
  const [limit,more]=useState(15);
  const {reports}=useContext(ActionContext)!;
  const labels:Record<string,string>=events?{concours:"Concours","test-gratuit":"Tests produits"}:localReasons;
  const matches=items.filter(d=>{
    const report=reports[d.slug];
    if(filter&&(events?d.category!==filter:!report||reportLabel(report.reason)!==labels[filter]))return false;
    return norm(d.title+" "+d.slug+" "+d.merchant+" "+(report?.note||"")).includes(norm(query.trim().replace(/^https?:\/\/[^/]+\/article\//,"")));
  }).sort((a,b)=>events?(a.endDate||"9999").localeCompare(b.endDate||"9999"):reports[b.slug].time-reports[a.slug].time);
  return <section className={s.list}>
    <h2>{events?"Concours et tests":"Mes signalements"}</h2>
    <p>{events?"Participations en cours ou sans date de fin. Les échéances les plus proches apparaissent en premier.":"Tes notes sont enregistrées dans ce navigateur. Clique sur « Archiver ou signaler » pour les revoir, les modifier ou les retirer."}</p>
    <div className={s.search}><label><Search size={18}/><input aria-label="Rechercher une fiche" placeholder="Titre, marque ou lien de l’article" value={query} onChange={e=>{search(e.target.value);more(15);}}/></label>
      <select aria-label="Filtrer les fiches" value={filter} onChange={e=>{choose(e.target.value);more(15);}}>
        <option value="">{events?"Concours et tests":"Tous les motifs"}</option>
        {Object.entries(labels).map(([v,label])=><option key={v} value={v}>{label}</option>)}
      </select>
    </div>
    <p role="status">{matches.length?matches.length+" fiche"+(matches.length===1?"":"s"):"Aucune fiche dans cette vue."}</p>
    {matches.slice(0,limit).map(deal=>{
      const r=reports[deal.slug];
      return <article key={deal.slug}>
        <div>
          <strong>{deal.category==="concours"?"Concours":deal.category==="test-gratuit"?"Test produit":deal.merchant}</strong>
          {deal.endDate&&<span> · Fin le {formatOfferEnd(deal.endDate)}</span>}
          <a className={s.title} href={"/article/"+deal.slug} target="_blank" rel="noopener">{deal.title} <ExternalLink size={15}/></a>
          {r&&<p>{date(r.time)} · {endReasons[r.reason]}{r.version!==deal.endVersion?" · Fiche modifiée":""}{r.note?" — "+r.note:""}</p>}
        </div>
        <OfferButtons slug={deal.slug}/>
      </article>;
    })}
    {limit<matches.length&&<button onClick={()=>more(n=>n+15)}>Afficher la suite</button>}
  </section>;
}
