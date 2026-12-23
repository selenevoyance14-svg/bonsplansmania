"use client";
import {codexLink} from "@/lib/offer-closure";
import {OfferButtons} from "./OfferActions";
import {useEffect,useMemo,useRef,useState,type ReactNode} from "react";
import {CalendarClock, Check, ChevronDown, ClipboardList, Clock3, Copy, ExternalLink, FileText, ListFilter, Pencil, RefreshCw, Search, ShoppingBag, X} from "lucide-react";
import {offerHasEnded,parisDay} from "@/lib/deal-archive";
import {euros, priceCents, type MerchantReading} from "@/lib/merchant-check";
import {readAdminResponse} from "@/lib/read-admin-response";
import {dailyGroup,dailyLabels,freshRead,isMorningReport,morningDue,validReport,type DailyGroup,type DailyReport} from "@/lib/daily-merchant";
import {LABELS,TYPES,bucket,canValidate,currentEntry,due,exportText,norm,scanLabel,
 type RecordEntry,type Entries,type Scan,type TriageOffer,type Decision} from "@/lib/offer-triage";
import s from "./triage.module.css";
const modes = {old:"Plus de 3 semaines",soon:"D’ici 3 jours",all:"Toutes les offres",done:"Mes relevés"};
type Mode=keyof typeof modes | "daily";
const reportGroups=Object.keys(dailyLabels) as DailyGroup[];
const priority=(group:DailyGroup)=>["up","down","out","blocked"].includes(group);
const fmt=(v:string)=>v.slice(0,10).split("-").reverse().join("/");
const stamp=(time:number)=>new Date(time).toLocaleString("fr-FR",{timeZone:"Europe/Paris",day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"});
const actions=Object.keys(LABELS) as Decision[];
const pageSize=10;
const domain="https://bonsplansmania.fr";
type Props={
  renderReminder?:(slug:string)=>ReactNode;
  offers:TriageOffer[]; asOf:number; offline?:boolean; authenticated?:boolean; onLogin?:()=>void; setSession?:(active:boolean)=>void;
  pending?:string[]; eligible?:string[]; onReview?:()=>void; onPrepare?:(slug:string,price:string)=>string;
};
type Row={item:TriageOffer;entry?:RecordEntry;scan?:Scan;group:DailyGroup;late:boolean;band:string;todo:boolean};
function useModal(){
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const dialog=ref.current!;
    dialog.showModal();
    return ()=>dialog.close();
  },[]);
  return ref;
}
function Art({item}:{item:TriageOffer}) {
  const [lost,setLost]=useState(false);
  return <div className={s.art}>{item.image&&!lost?
    <img alt="" src={item.image} onError={()=>setLost(true)} loading="lazy"/>:<ShoppingBag size={26}/>}</div>;
}
function Note({row,now,close,save,forward,left,reminder}:{reminder?:ReactNode;row:Row;left:number;now:number;close:()=>void;save:(r?:RecordEntry)=>boolean;forward?:()=>void}){
  const dialog=useModal();
  const {item,entry,scan,late}=row;
  const [action,choose]=useState<Decision|undefined>(entry?.action);
  const [failed,setFailed]=useState(false);
  const [note,setNote]=useState(entry?.note||"");
  const [amount,price]=useState(entry?.cents?euros(entry.cents):"");
  const cents=priceCents(amount);
  const valid=canValidate(item,now);
  const invalid=!action || action==="same"&&!valid || action==="changed"&&(
    (!!amount.trim()&&!cents)||(!note.trim()&&(!cents||item.multi||!priceCents(item.price)||cents===priceCents(item.price)))) ||
    action==="out"&&!note.trim() || action==="same"&&(!item.price||item.multi||!item.link||item.category==="code-promo")&&!note.trim();
  return <dialog ref={dialog} className={s.modal} onCancel={close} aria-labelledby="trTitle">
    <div className={s.line}><b>{item.merchant} · {TYPES[item.category]}{forward?" · "+left+" dans la série":""}</b><button aria-label="Fermer la fenêtre" onClick={close}><X size={20}/></button></div>
    <div className={s.product}><Art item={item}/><h2 id="trTitle">{item.title}</h2></div>
    <div className={s.box}>
      <div>Prix publié<strong>{item.price||"Pas de prix unique"}</strong></div>
      <div>Fiche du<strong>{fmt(item.updated)}</strong></div>
      {item.endDate&&<div>Fin annoncée<strong>{fmt(item.endDate)}</strong></div>}
    </div>
    {late&&<p className={s.warning}>Date de fin dépassée. Vérifie les conditions ou la nouvelle période avant toute correction.</p>}
    {scan&&<p className={s.warning}>{row.group==="manual"?"À vérifier"+(scan.priceCents?" · "+euros(scan.priceCents):""):scanLabel(item,scan)} · {stamp(Date.parse(scan.checkedAt))}. {scan.product} {scan.message}</p>}
    <div className={s.tools}>
      {item.link&&<a href={domain+"/go/"+item.link} target="_blank" rel="noopener nofollow sponsored noreferrer" className={s.primary}>Voir chez le marchand <ExternalLink size={16}/></a>}
      <a href={domain+"/article/"+item.slug} target="_blank" rel="noopener noreferrer">Lire mon article <FileText size={17}/></a>
    </div>
    <OfferButtons slug={item.slug}/>
    {item.link&&<small>Lien affilié. Bons Plans Mania peut percevoir une commission sur les achats effectués via ce lien.</small>}
    <p>{item.multi?"Vérifie chaque produit dans l’article. Un lien ne couvre pas toute la sélection.":item.merchant==="Prozis"||item.category==="code-promo"?"Vérifie le code au panier, les cadeaux, le seuil d’achat et les exclusions.":item.merchant==="Carrefour"?"Vérifie le magasin, le vendeur, la variante, le stock et le prix payé. Distingue la remise immédiate du montant crédité sur la carte.":"Vérifie le produit, le vendeur, le stock, le prix final et les conditions."}</p>
    {reminder}
    <form onSubmit={e=>{e.preventDefault();if(!action||invalid)return;setFailed(!save({action,version:item.version,note:note.trim(),cents:action==="changed"?cents:undefined,time:Date.now()}));}}>
      <div className={s.decisions}>{actions.map(a=><button type="button" key={a} aria-pressed={a===action} disabled={a==="same"&&!valid} onClick={()=>choose(a)}>{LABELS[a]}</button>)}</div>
      {action==="archived"&&<p className={s.warning}>À utiliser si tu as déjà archivé l’article ailleurs. La fiche quittera tes contrôles sur ce navigateur.</p>}
      {failed&&<p role="alert" className={s.warning}>Enregistrement impossible dans ce navigateur. Vérifie que le stockage est autorisé, puis réessaie.</p>}
      {action==="changed"&&!item.multi&&<label>Prix constaté en euros, si applicable<input inputMode="decimal" placeholder="Ex. 19,90" value={amount} onChange={e=>price(e.target.value)}/></label>}
      <label>{action==="out"?"Précise ce que tu as vu chez le marchand":action==="changed"?"Correction à apporter":"Note de contrôle"}
        <textarea value={note} rows={2} placeholder="Code testé, nouvelle condition, rupture de stock…" maxLength={520} onChange={e=>setNote(e.target.value)}/></label>
      {action&&invalid&&<small role="status">{action==="changed"&&amount.trim()&&!cents?"Saisis un montant en euros.":"Ajoute une précision sur ton contrôle ou choisis un autre résultat."}</small>}
      <div className={s.tools}><button className={s.primary} type="submit" disabled={!!invalid}><Check size={18}/>{forward?"Enregistrer et continuer":"Enregistrer"}</button>
        {forward&&<button type="button" onClick={forward}>Passer</button>}
        {entry&&<button type="button" onClick={()=>setFailed(!save())}>Annuler ce relevé</button>}
      </div>
      <small>Relevé privé dans ce navigateur. Aucune modification du site. « À revoir » revient dans 24 h, « Déjà archivée » reste à part jusqu’à une modification de la fiche ou l’annulation du relevé. Les autres reviennent dans 7 jours.</small>
    </form>
  </dialog>;
}
function Report({body,close}:{body:string;close:()=>void}){
  const dialog=useModal();
  const field=useRef<HTMLTextAreaElement>(null);
  const [message,set]=useState("");
  const [draft,write]=useState(body);
  const link=codexLink(draft);
  return <dialog ref={dialog} className={s.modal} onCancel={close} aria-labelledby="trReport">
    <div className={s.line}><h2 id="trReport">Mon bilan pour Codex</h2><button aria-label="Fermer la fenêtre" onClick={close}><X size={20}/></button></div>
    <p>Relis les observations filtrées avant de les transmettre. Les fiches « À revoir » et « Déjà archivée » restent à part. Aucun envoi automatique.</p>
    <textarea aria-label="Bilan à copier" ref={field} rows={12} value={draft} onChange={e=>{write(e.target.value);set("")}}/>
    {link.length>=7500&&<p>Pour ce bilan long, copie le texte ou filtre tes relevés par marchand.</p>}
    <div className={s.tools}>
      {draft.trim()&&link.length<7500&&<a className={s.primary} href={link} rel="noreferrer" onClick={()=>set("Vérifie le projet dans l’application et clique sur Envoyer. Si rien ne s’ouvre, utilise Copier le bilan.")}>Ouvrir dans Codex <ExternalLink size={16}/></a>}
      <button onClick={async()=>{
      try{await navigator.clipboard.writeText(field.current!.value);set("Bilan copié.");}
      catch{field.current?.focus();field.current?.select();set("Texte sélectionné. Copie-le avec ⌘ C ou Ctrl C.");}
    }}><Copy size={17}/>Copier le bilan</button><button onClick={close}>Fermer</button></div>
    <p role="status">{message}</p>
  </dialog>
}

export default function OfferTriage({offers,renderReminder,asOf,offline=false,authenticated,onLogin,setSession,pending=[],eligible=[],onReview,onPrepare}:Props){
  const key="bpm:hors-amazon:v1:"+(offline?"fichier":"admin");
  const [entries,put]=useState<Entries>({});
  const [scans,setScans]=useState<Record<string,Scan>>({});
  const [daily,setDaily]=useState<DailyReport>();
  const [problem,setProblem]=useState("");
  const [retry,refresh]=useState(0);
  const [lost,setLost]=useState(false);
  const [clock,now]=useState(asOf);
  const [mode,tab]=useState<Mode>("old");
  const [oldestFirst,setOldestFirst]=useState(false);
  const [merchant,store]=useState("");
  const [kind,filter]=useState("");
  const [term,search]=useState("");
  const [page,go]=useState(0);
  const [current,setCurrent]=useState("");
  // Garder la version au début de la saisie, même après un événement storage.
  const opened=useRef<string|undefined>(undefined);
  function focus(slug:string){
    opened.current=JSON.stringify(entries[slug]);
    setCurrent(slug);
  }
  const [report,setReport]=useState("");
  const [status,tell]=useState("");
  const [left,limit]=useState(0);
  const [loading,setLoading]=useState(false);
  const controller=useRef<AbortController|null>(null);
  const start=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    function reload(){
      now(Date.now());
      try{
        const data=JSON.parse(localStorage.getItem(key)||"{}");
        if(!data||typeof data!=="object"||Array.isArray(data))throw new Error();
        put(data);
      }catch{setLost(true)}
    }
    function sync(e:StorageEvent){if(e.key===key||e.key===null)reload()}
    queueMicrotask(reload);
    const timer=window.setInterval(()=>now(Date.now()),60000);
    window.addEventListener("storage",sync);
    return ()=>{clearInterval(timer);window.removeEventListener("storage",sync);controller.current?.abort()};
  },[key]);
  const parisDate=parisDay(new Date(clock));
  const dueToday=morningDue(clock);
  useEffect(()=>{
    if(offline||!authenticated)return;
    const abort=new AbortController();
    let busy=false;
    async function load(){
      if(busy||document.hidden)return;
      busy=true;
      try{
        const res=await fetch("/api/admin/merchant-daily",{cache:"no-store",credentials:"same-origin",signal:abort.signal});
        if(res.status===401&&!abort.signal.aborted){
          setSession?.(false);
          setScans({});
          tab(current=>current==="daily"?"old":current);
          filter("");
        }
        if(!res.ok)throw new Error(res.status===401?"Session expirée. Reconnecte-toi pour voir le bilan.":"Bilan indisponible. Tu peux toujours lire les prix en ligne.");
        const {report:data}=await readAdminResponse<{report:DailyReport|null}>(res);
        if(data!==null&&!validReport(data,Date.now()))throw new Error("Bilan incomplet. Relance la lecture.");
        if(!abort.signal.aborted){
          setDaily(data??undefined);
          setProblem(data?"":dueToday?"Le bilan du jour n’est pas encore arrivé. Actualisation automatique.":"Le bilan du jour est prévu pour 8 h 30.");
          now(Date.now());
        }
      }catch(e){
        if(!abort.signal.aborted){setDaily(undefined);setProblem(e instanceof Error?e.message:"Bilan indisponible.");}
      }finally{busy=false}
    }
    void load();
    const timer=setInterval(load,5*60000);
    document.addEventListener("visibilitychange",load);
    return ()=>{clearInterval(timer);abort.abort();document.removeEventListener("visibilitychange",load)};
  },[authenticated,offline,retry,parisDate,dueToday,setSession]);
  const morning=authenticated&&!offline&&isMorningReport(daily,clock)?daily:undefined;
  const all=useMemo(()=>offers.map(item=>{
    const entry=currentEntry(item,entries[item.slug],clock);
    const auto=freshRead(item,morning?.scans[item.slug],clock);
    const local=freshRead(item,scans[item.slug],clock);
    const scan=local&&(!auto||auto.deferred||local.checkedAt>=auto.checkedAt)?local:auto;
    const group=dailyGroup(item,scan,clock);
    const late=offerHasEnded(item.endDate,new Date(clock));
    const newSignal=entry?.action!=="archived"&&!!scan&&priority(group)&&Date.parse(scan.checkedAt)>(entry?.time??0);
    return {item,entry,scan,group,late,band:bucket(item,clock),todo:newSignal||due(item,entry,clock)};
  }),[offers,entries,clock,scans,morning]);
  const visibleOffers=all.filter(r=>r.entry?.action!=="archived");
  const groups=visibleOffers.reduce((acc,r)=>{acc[r.group]=(acc[r.group]??0)+1;return acc},{} as Record<DailyGroup,number>);
  const attention=all.filter(r=>r.todo&&(priority(r.group)||r.late)).length;
  function inMode(r:Row,v:Mode){
    if(v!=="done"&&r.entry?.action==="archived")return false;
    if(v==="daily")return kind==="alerts"?r.todo&&(priority(r.group)||r.late):r.group===kind;
    return v==="done"?!!r.entry:r.todo&&(v==="all"||r.band===v);
  }
  const subset=all.filter(r=>inMode(r,mode));
  const stores=new Map<string,number>();
  for (const {item} of subset) stores.set(item.merchant,(stores.get(item.merchant)||0)+1);
  const query=norm(term.replace(/^https?:\/\/[^/]+\/article\//,"")).split(/\s+/).filter(Boolean);
  function typeMatch(r:Row) {
    if(mode==="daily"||!kind)return true;
    if(mode==="done")return r.entry?.action===kind;
    if(kind==="late")return r.late;
    if(kind==="multi")return r.item.multi;
    if(kind==="scan")return r.item.canScan;
    if(kind==="manual")return !r.item.canScan;
    if(kind==="delta")return r.scan&&(r.scan.stock==="out"||!!r.scan.priceCents&&r.scan.priceCents!==priceCents(r.item.price));
    return r.item.category===kind;
  }
  const rank=(r:Row)=>priority(r.group)?0:r.late?1:r.item.endDate?2:r.band==="soon"?3:4;
  const order=(a:Row,b:Row)=>mode==="done"?(b.entry?.time||0)-(a.entry?.time||0):
    oldestFirst?(a.item.publishedAt||a.item.updated).localeCompare(b.item.publishedAt||b.item.updated)||a.item.slug.localeCompare(b.item.slug):
    rank(a)-rank(b)||(rank(a)===2?a.item.endDate!.localeCompare(b.item.endDate!):0)
    ||(mode==="soon"?1:-1)*a.item.updated.localeCompare(b.item.updated)||a.item.slug.localeCompare(b.item.slug);
  const rows=subset.filter(r=>(!merchant||r.item.merchant===merchant)&&typeMatch(r)
    &&query.every(t=>norm(r.item.merchant+" "+r.item.title+" "+r.item.slug).includes(t))).sort(order);
  const total=Math.ceil(rows.length/pageSize);
  const pos=Math.min(page,Math.max(0,total-1));
  const visible=rows.slice(pos*pageSize,(pos+1)*pageSize);
  const active=current?all.find(r=>r.item.slug===current):undefined;
  const ix=rows.findIndex(r=>r.item.slug===current);
  const next=left>1&&ix>=0&&rows.length>1 ? rows[(ix+1)%rows.length] : undefined;
  const queue=rows.filter(r=>r.entry?.action!=="archived"&&r.item.canScan&&!r.late&&!freshRead(r.item,scans[r.item.slug],clock)).slice(0,25);
  function reset(v:Mode=mode==="daily"?"all":mode,group=""){tab(v);filter(group);store("");search("");go(0);tell("")}
  function showDaily(group:string){
    reset("daily",group);
    start.current?.scrollIntoView({block:"start"});
  }
  function navigate(n:number){go(n);start.current?.scrollIntoView({block:"start"})}
  function begin(slug:string){
    limit(Math.min(rows.length,pageSize));focus(slug);
  }
  function save(r?:RecordEntry) {
    if(!active)return false;
    if(r?.action==="same"&&!canValidate(active.item,Date.now())){
      now(Date.now());return false;
    }
    const updated={...entries};
    if(r)updated[current]=r;else delete updated[current];
    try{
      const latest=JSON.parse(localStorage.getItem(key)||"{}");
      if(JSON.stringify(latest[current])!==opened.current){
        put(latest);tell("Ce relevé a changé dans un autre onglet. Relis-le avant de le remplacer.");focus("");return false;
      }
      if(!latest||typeof latest!=="object"||Array.isArray(latest))throw new Error();
      Object.assign(updated,latest);
      for(const id of Object.keys(updated))if(id!==current&&!latest[id])delete updated[id];
      if(r)updated[current]=r;else delete updated[current];
      localStorage.setItem(key,JSON.stringify(updated));setLost(false);
    }catch{setLost(true);return false}
    now(Date.now());put(updated);
    tell(active.item.title+" — "+(!r?"Fiche remise dans la liste.":r.action==="archived"?
      "Marquée « Déjà archivée » dans Mes relevés. Site inchangé.":"Relevé « "+LABELS[r.action]+" » enregistré dans Mes relevés. Site inchangé."));
    limit(n=>n-1);focus(r&&mode!=="done"&&next?next.item.slug:"");
    return true;
  }
  async function scanBatch(){
    if(offline||!queue.length||controller.current)return;
    if(!authenticated){onLogin?.();return}
    const task=new AbortController();controller.current=task;setLoading(true);
    let count=0;
    try{
      for (const {item} of queue){
        if(task.signal.aborted)break;
        tell("Lecture "+(count+1)+" sur "+queue.length+" · "+item.merchant);
        const res=await fetch("/api/admin/merchant-check",{method:"POST",credentials:"same-origin",cache:"no-store",signal:task.signal,
          headers:{"Content-Type":"application/json"},body:JSON.stringify({slug:item.slug})});
        if(res.status===401){onLogin?.();tell("Reconnecte-toi pour continuer.");return}
        if(!res.ok)throw new Error();
        const value=await readAdminResponse<MerchantReading>(res);
        if(!Number.isFinite(Date.parse(value.checkedAt))||!["unknown","in","out"].includes(value.stock)
          ||typeof value.message!=="string"||(value.product!=null&&typeof value.product!=="string")
          ||value.priceCents!=null&&(!Number.isSafeInteger(value.priceCents)||value.priceCents<=0))throw new Error();
        if(task.signal.aborted)break;
        setScans(prev=>({...prev,[item.slug]:{...value,version:item.version}}));count++;
        if(count<queue.length)await new Promise(resolve=>setTimeout(resolve,count%5===0?1600:450));
      }
      tell((task.signal.aborted?"Lecture arrêtée. ":"")+count+" fiche(s) consultée(s). Confirme les prix et les conditions avant toute correction.");
    }catch{tell((task.signal.aborted?"Lecture arrêtée. ":"Lecture interrompue. ")+count+" relevé(s) récupéré(s). Les autres fiches restent à vérifier.")}
    finally{setLoading(false);controller.current=null}
  }
  const history=mode==="done";
  const displayed=mode==="daily";
  const reportTime=morning&&Date.parse(morning.finishedAt);

  const scanned=visibleOffers.filter(r=>r.scan&&!r.scan.deferred).length;
  const late=subset.filter(r=>r.late&&(!merchant||r.item.merchant===merchant)
    &&query.every(t=>norm(r.item.merchant+" "+r.item.title+" "+r.item.slug).includes(t))).length;
  return <section className={s.root} aria-label="Suivi hors Amazon">
    {!offline&&<div className={s.daily} aria-label="Bilan hors Amazon" id="bilan-du-matin">
      <div className={s.dailyHead}>
        <div><h2>Bilan du matin · 8 h 30</h2>
          <p role="status">{!authenticated?"Connecte-toi pour voir les prix et les alertes hors Amazon. Le bilan reste privé.":
            problem||(reportTime?
              "Relevé du "+stamp(reportTime)+" (Paris) · "+scanned+" résultats récents sur "+visibleOffers.length+" offres":
              daily?(dueToday?"Bilan du jour en retard. ":"En attente du bilan du jour. ")+"Dernier passage le "+stamp(Date.parse(daily.finishedAt))+" (Paris).":
              "Chargement du bilan…")}</p></div>
        {authenticated?<button disabled={loading} onClick={()=>refresh(n=>n+1)}><RefreshCw size={16}/>Actualiser le bilan</button>:
          <button type="button" className={s.primary} onClick={onLogin}>Se connecter pour voir le bilan</button>}
      </div>
      {morning&&<><div className={s.dailyGroups}>
        {reportGroups.map(group=><button key={group} disabled={loading||!groups[group]} aria-pressed={displayed&&kind===group} onClick={()=>showDaily(group)}>
          <strong>{groups[group]||0}</strong>{dailyLabels[group]}</button>)}
      </div>
      <div className={s.dailyBottom}>
        <p>Bilan prévu à 8 h 30, heure de Paris. Prix affichés hors codes et avantages carte, à confirmer. Les lectures lancées ici sont incluses. Aucune fiche modifiée.</p>
        <button className={s.primary} disabled={loading||!attention} onClick={()=>showDaily("alerts")}>Voir les alertes ({attention})</button>
      </div></>}
    </div>}
    <div className={s.tabs}>{(Object.keys(modes) as (keyof typeof modes)[]).map((v,i)=>{
      const Icon=[CalendarClock,Clock3,ShoppingBag,ClipboardList][i];
      return <button key={v} disabled={loading} aria-pressed={mode===v} onClick={()=>reset(v)}>
        <Icon size={20}/> {modes[v]} <b>{all.filter(r=>inMode(r,v)).length}</b></button>})}</div>
    <div className={s.panel} ref={start}>
      <div className={s.head}>
        <div><h2>{displayed?(kind==="alerts"?"Alertes à examiner":dailyLabels[kind as DailyGroup]):history?"Mes contrôles":mode==="old"?"À vérifier en priorité":mode==="soon"?"Bientôt trois semaines":"Toutes mes offres hors Amazon"}</h2>
          <p>{displayed?(kind==="alerts"?"Écarts, accès impossibles, ruptures possibles et dates dépassées à contrôler.":"Résultats pour toutes les fiches de ce groupe, même si tu les as déjà examinées. Vérifie le produit, le vendeur et les conditions."):history?"Relevés de ce navigateur. Tu peux modifier ou annuler chaque contrôle.":mode==="soon"?"Fiches qui atteindront le seuil du bandeau dans les 72 heures.":mode==="old"?"Le bandeau dépend de la dernière génération du site. Vérifie la validité de l’offre.":"Les fiches permanentes et archivées sont écartées."}</p></div>
        {history?<button className={s.primary} disabled={!rows.some(r=>r.entry?.action!=="later")} onClick={()=>setReport(exportText(rows))}><Copy size={18}/> Bilan pour Codex</button>:
          <button className={s.primary} disabled={!rows.length||loading} onClick={()=>begin(visible[0].item.slug)}><ClipboardList size={18}/>{rows.length>1?"Vérifier "+Math.min(rows.length,pageSize)+" fiches":"Vérifier la fiche"}</button>}
      </div>
      <div className={s.controls}>
        <label><Search size={19}/><input aria-label="Rechercher une offre" type="search" placeholder="Produit, marque, article…" value={term} onChange={e=>{search(e.target.value);go(0)}}/></label>
        <label><ShoppingBag size={18}/><select aria-label="Marchand" value={merchant} onChange={e=>{store(e.target.value);go(0)}}>
          <option value="">Tous les marchands</option>
          {merchant&&!stores.has(merchant)&&<option value={merchant}>{merchant} (0)</option>}
          {[...stores.keys()].sort((a,b)=>a.localeCompare(b,"fr")).map(m=><option key={m} value={m}>{m} ({stores.get(m)})</option>)}
        </select><ChevronDown size={16}/></label>
        {!displayed?<label><ListFilter size={20}/><select aria-label="Filtrer les offres" value={kind} onChange={e=>{filter(e.target.value);go(0)}}>
          <option value="">{history?"Tous les résultats":"Tous les types"}</option>
          {history?actions.map(k=><option key={k} value={k}>{LABELS[k]}</option>):<>
          <option value="late">Date de fin dépassée</option><option value="multi">Sélections</option>
          {Object.entries(TYPES).map(([v,label])=><option key={v} value={v}>{label}</option>)}
          {!offline&&<><option value="scan">Lecture possible</option><option value="manual">Contrôle manuel</option><option value="delta">Écarts et ruptures possibles</option></>}
          </>}
        </select><ChevronDown size={16}/></label>:<button onClick={()=>reset("all")}>Toutes les offres</button>}
      </div>
      <div className={s.quick}>
        {!history&&<button type="button" aria-pressed={oldestFirst} onClick={()=>{setOldestFirst(v=>!v);go(0)}}>Publications les plus anciennes</button>}
        {["Carrefour","Prozis","Greenweez"].map(m=>stores.has(m)&&<button key={m} aria-pressed={merchant===m} onClick={()=>{store(merchant===m?"":m);go(0)}}>{m} <b>{stores.get(m)}</b></button>)}
        {!history&&!displayed&&(late>0||kind==="late")&&<button aria-pressed={kind==="late"} onClick={()=>{filter(kind==="late"?"":"late");go(0)}}>Date dépassée <b>{late}</b></button>}
        {(term||merchant||(!displayed&&kind))&&<button onClick={()=>displayed?reset("daily",kind):reset()}><X size={15}/>Effacer les filtres</button>}
      </div>
      <div className={s.strip}><strong>{rows.length} fiche{rows.length===1?"":"s"} {history?"dans le bilan":displayed?"dans ce groupe":"à contrôler"}</strong>
        {!offline&&!history&&<button disabled={!loading&&!queue.length} onClick={()=>loading?controller.current?.abort():scanBatch()}><RefreshCw size={17}/>{loading?"Arrêter":queue.length?"Lire "+queue.length+" prix en ligne":"Aucun prix à lire"}</button>}
        {pending.length>0&&<button onClick={onReview}>Mon lot ({pending.length})</button>}
        <span>{history?"Relevés les plus récents":oldestFirst?"De la plus ancienne à la plus récente":"Écarts et ruptures en priorité"}</span>
      </div>
      {lost&&<p className={s.warning} role="alert">Stockage indisponible. Aucun nouveau relevé ne peut être enregistré.</p>}
      <div role="status">{status&&<p className={s.info}>{status}</p>}</div>
      {!rows.length&&<p className={s.blank}>{history?"Aucun relevé dans cette vue.":"Aucune fiche restante dans cette vue."} <button onClick={()=>reset("all")}>Voir toutes les offres</button></p>}
      {visible.map(({item,entry,late,scan,group})=><article key={item.slug} className={s.row}>
        <Art item={item}/>
        <div className={s.main}>
          <div className={s.meta}><b>{item.merchant}</b><span>{item.multi?"Sélection":TYPES[item.category]}</span>
            {history&&entry?<em>{LABELS[entry.action]} · {stamp(entry.time)}</em>:late?<em>Fin annoncée le {fmt(item.endDate!)}</em>:null}</div>
          <h3><a href={domain+"/article/"+item.slug} target="_blank" rel="noopener noreferrer">{item.title}</a></h3>
          <div className={s.detail}>{!history&&oldestFirst&&item.publishedAt?"Publiée le "+fmt(item.publishedAt)+" · ":""}Fiche du {fmt(item.updated)}{item.endDate&&!late?" · Fin annoncée le "+fmt(item.endDate):""}
          {!history&&entry&&" · Dernier relevé le "+stamp(entry.time)}{pending.includes(item.slug)&&" · Déjà dans le lot"}</div>
          {entry?.action!=="archived"&&renderReminder?.(item.slug)}
          {scan&&!scan.deferred&&!history&&<b className={s.reading}>{dailyLabels[group]} · {scan.priceCents?euros(scan.priceCents)+" · ":""}{stamp(Date.parse(scan.checkedAt))}</b>}
          {!history&&group==="manual"&&!late&&<div className={s.detail}>{scan?(scan.priceCents?"Référence, variante ou stock à confirmer.":scan.message):item.merchant==="Prozis"?"Lien court ou panier à vérifier avec le code.":item.multi?"Plusieurs produits à contrôler.":"Conditions à vérifier manuellement."}</div>}
          {history&&entry&&<p>{entry.cents?"Prix constaté "+euros(entry.cents)+" · ":""}{entry.note}</p>}
        </div>
        <div className={s.published}><span>Prix publié</span><strong>{item.price||"Non précisé"}</strong></div>
        <div className={s.column}>
          <button aria-label={(history?"Revoir ":"Contrôler ")+item.title} onClick={()=>begin(item.slug)} disabled={loading}>{history?<Pencil size={16}/>:<Search size={16}/>}{history?"Revoir":"Contrôler"}</button>
          <OfferButtons slug={item.slug} disabled={loading}/>
          {history&&entry?.action==="changed"&&entry.cents&&entry.cents!==priceCents(item.price)&&canValidate(item,clock)&&item.canScan&&eligible.includes(item.slug)&&!pending.includes(item.slug)&&onPrepare&&
            <button onClick={()=>{tell(onPrepare(item.slug,euros(entry.cents!)));start.current?.scrollIntoView()}}>Ajouter au lot</button>}
        </div>
      </article>)}
      {total>1&&<div className={s.foot}><button disabled={!pos} onClick={()=>navigate(pos-1)}>Précédent</button><span>Page {pos+1} sur {total}</span><button disabled={pos+1>=total} onClick={()=>navigate(pos+1)}>Suivant</button></div>}
    </div>
    {active&&<Note key={active.item.slug} row={active} reminder={active.entry?.action!=="archived"&&renderReminder?.(active.item.slug)} left={left} now={clock} close={()=>focus("")} forward={!history&&next?()=>{limit(n=>n-1);focus(next.item.slug)}:undefined} save={save}/>}
    {report&&<Report body={report} close={()=>setReport("")}/>}
  </section>;
}
