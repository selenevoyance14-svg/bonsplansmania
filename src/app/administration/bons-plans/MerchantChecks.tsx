"use client";

import {OfferButtons} from "./OfferActions";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Check, ClipboardList, Copy, ExternalLink, RefreshCw, Search, Store } from "lucide-react";
import { formatOfferEnd, offerHasEnded, parisDay, type LinkHealth } from "@/lib/deal-archive";
import { merchantKey, productMerchantOptions } from "@/lib/admin-product-deals";
import { CHECKS_KEY, difference, euros, needsAttention, priceCents, recent, stateOf, versionOf,
  type MerchantReading, type CheckRecord, type ReviewState, type Stock } from "@/lib/merchant-check";
import { readAdminResponse } from "@/lib/read-admin-response";
import type { CockpitDeal } from "./DealsCockpit";
import css from "./checks.module.css";

type Props = {
  deals: CockpitDeal[];
  authenticated: boolean;
  onLogin: () => void;
  links: Record<string, LinkHealth>;
  reminders: Record<string, string>;
  pending: { slug: string }[];
  onPrepare: (deal: CockpitDeal, price: string) => string;
  onReview: () => void;
  onEdit: (deal: CockpitDeal) => void;
};
type Checks = Record<string, CheckRecord>;
const states: Record<ReviewState, string> = {
  todo: "À contrôler", manual: "À vérifier", read: "À confirmer", changed: "Prix différent",
  out: "Indisponibilité", confirmed: "Vérifiée",
};
const filters = {
  all: "Toutes", todo: "À contrôler", changed: "Prix différent", out: "Indisponibilité",
  manual: "À vérifier", read: "À confirmer", confirmed: "Vérifiées",
};
type Filter = keyof typeof filters;
const stockLabels = { in: "En stock", out: "Indisponible", unknown: "Stock inconnu" };
const timestamp = (iso: string) => new Date(iso).toLocaleString("fr-FR", {
  timeZone: "Europe/Paris", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
});

function loadChecks(): Checks {
  const values = JSON.parse(localStorage.getItem(CHECKS_KEY) || "{}");
  if (!values || typeof values !== "object" || Array.isArray(values)) throw new Error();
  return Object.fromEntries(Object.entries(values as Checks).filter(([, v]) => v && typeof v.checkedAt === "string"
    && Number.isFinite(Date.parse(v.checkedAt)) && ["page", "manual"].includes(v.method)
    && ["in", "out", "unknown"].includes(v.stock) && typeof v.version === "string"
    && (v.priceCents == null || (Number.isSafeInteger(v.priceCents) && v.priceCents > 0))
    && [v.product, v.note, v.host, v.message].every(field => field == null || typeof field === "string")));
}

export default function MerchantChecks({ deals, authenticated, onLogin, links, reminders, pending, onPrepare, onReview, onEdit }: Props) {
  const [records, setRecords] = useState<Checks>({});
  const [now, setNow] = useState(0);
  const [storageError, setStorageError] = useState(false);
  const [merchant, setMerchant] = useState("all");
  const [advent, setAdvent] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [order, setOrder] = useState("priority");
  const [selection, setSelection] = useState("");
  const [info, setInfo] = useState("");
  const [progress, setProgress] = useState("");
  const [running, setRunning] = useState("");
  const controller = useRef<AbortController | null>(null);
  const list = useRef<HTMLDivElement>(null);
  const detail = useRef<HTMLElement>(null);

  useEffect(() => {
    function reload() {
      try { setRecords(loadChecks()); } catch { setStorageError(true); }
      setNow(Date.now());
    }
    function sync(event: StorageEvent) { if (event.key === CHECKS_KEY) reload(); }
    const timer = window.setInterval(() => setNow(Date.now()), 30000);
    window.addEventListener("storage", sync);
    queueMicrotask(reload);
    return () => { controller.current?.abort(); window.clearInterval(timer); window.removeEventListener("storage", sync); };
  }, []);

  const merchants = useMemo(() => productMerchantOptions(deals), [deals]);
  const rows = useMemo(() => {
    const day = parisDay(new Date(now));
    const terms = merchantKey(query.replace(/^https?:\/\/[^/]+\/article\//, "")).split(/\s+/).filter(Boolean);
    return deals.filter(d => (!advent || d.category === "calendrier-avent") && (merchant === "all" || merchantKey(d.merchant) === merchant)
      && terms.every(term => merchantKey(d.title + " " + d.merchant + " " + d.slug).includes(term))).map(deal => {
      const record = records[deal.slug];
      const check = recent(deal, record, now) ? record : undefined;
      const attention = needsAttention(deal, links[deal.slug], reminders[deal.slug], day, now);
      const state = stateOf(deal, check, now);
      return { deal, check, state, attention, last: record ? Date.parse(record.checkedAt) : 0 };
    }).sort((a, b) => {
      if (order === "priority") {
        const rank = (v: typeof a) => v.state === "confirmed" ? 5 : v.attention ? 0
          : v.state === "changed" || v.state === "out" ? 1 : v.state === "todo" ? 2 : 3;
        return rank(a) - rank(b);
      }
      if (order === "oldest") return a.last - b.last || a.deal.updated.localeCompare(b.deal.updated);
      if (order === "latest") return b.last - a.last;
      return 0;
    });
  }, [advent, deals, query, merchant, links, reminders, records, now, order]);
  const visible = rows.filter(r => filter === "all" || r.state === filter);
  const nextBatch = visible.filter(row => row.state === "todo" && row.deal.canRead).slice(0, 5);
  const focus = rows.find(row => row.deal.slug === selection) || visible[0];
  const index = visible.findIndex(r => r === focus);
  const following = visible[(index + 1) % visible.length];

  const [copyText, setCopyText] = useState("");
  async function copyReport() {
    const lines = visible.flatMap(({ deal, check, state }) => check ? [
      [deal.merchant + " · " + deal.title, "https://bonsplansmania.fr/article/" + deal.slug,
        (check.method === "manual" ? "Contrôle manuel" : "Lecture automatique à confirmer") + " du " + timestamp(check.checkedAt) + " · " + states[state],
        "Publié " + deal.price + " / Relevé " + (check.priceCents ? euros(check.priceCents) : "inconnu") + " · " + stockLabels[check.stock],
        check.message, check.note].filter(Boolean).join("\n")
    ] : []);
    const report = "Bons Plans Mania · Contrôles hors Amazon · " + lines.length + " fiche(s)\n\n" + lines.join("\n\n");
    try {
      await navigator.clipboard.writeText(report);
      setCopyText("");
      setProgress("Bilan copié avec les notes et les liens de " + lines.length + " fiche(s).");
    } catch { setCopyText(report); }
  }
  function reset() {
    setSelection(""); setInfo(""); setProgress(""); setCopyText("");
    list.current?.scrollTo(0, 0);
  }
  function select(slug: string, scroll = false) {
    setSelection(slug); setInfo("");
    if (scroll && !window.matchMedia("(max-width: 1150px)").matches) requestAnimationFrame(() => list.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: "nearest" }));
    if (window.matchMedia("(max-width: 1150px)").matches) detail.current?.scrollIntoView({ block: "start" });
  }
  function save(deal: CockpitDeal, record: CheckRecord) {
    setNow(Date.now());
    setRecords(old => ({ ...old, [deal.slug]: record }));
    try {
      const saved = loadChecks();
      saved[deal.slug] = record;
      localStorage.setItem(CHECKS_KEY, JSON.stringify(saved));
    } catch { setStorageError(true); }
  }
  async function run(items: CockpitDeal[]) {
    if (controller.current || !items.length) return;
    if (!authenticated) { onLogin(); return; }
    const task = new AbortController();
    controller.current = task;
    setInfo("");
    let done = 0, prices = 0;
    try {
      for (const deal of items) {
        if (task.signal.aborted) break;
        setRunning(deal.slug);
        setProgress("Lecture " + (done + 1) + " sur " + items.length + " · " + deal.merchant);
        const response = await fetch("/api/admin/merchant-check", {
          method: "POST", credentials: "same-origin", cache: "no-store", signal: task.signal,
          headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug: deal.slug }),
        });
        if (response.status === 401) { onLogin(); setProgress("Reconnecte-toi pour reprendre le contrôle."); return; }
        const data = await readAdminResponse<MerchantReading>(response);
        if (!response.ok || !Number.isFinite(Date.parse(data.checkedAt))) throw new Error();
        if (task.signal.aborted) break;
        if (data.priceCents) prices++;
        save(deal, { ...data, checkedAt: new Date().toISOString(), method: "page", version: versionOf(deal), note: records[deal.slug]?.note });
        done++;
      }
      setProgress(done + " fiche(s) consultée(s) · " + prices + " prix unique(s) lu(s). Vérifie les conditions chez le marchand.");
    } catch {
      setProgress((task.signal.aborted ? "Lecture arrêtée." : "Service indisponible. Réessaie ou vérifie manuellement.") + " " + done + " fiche(s) traitée(s).");
    } finally { controller.current = null; setRunning(""); }
  }

  return <section className={css.checks} aria-label="Vérification hors Amazon">
    <div className={css.controls}>
      <label><input type="checkbox" checked={advent} onChange={e => { setAdvent(e.target.checked); reset(); }} /> Calendriers de l’Avent</label>
      <label>Marchand<select value={merchant} onChange={e => { setMerchant(e.target.value); reset(); }}>
        <option value="all">Tous les marchands ({deals.length})</option>
        {merchants.map(m => <option value={m.key} key={m.key}>{m.label} ({m.count})</option>)}
      </select></label>
      <label>Recherche<span><Search size={17}/><input type="search" value={query} placeholder="Produit, marque ou lien…" onChange={e => { setQuery(e.target.value); reset(); }}/></span></label>
      <label>Trier par<select value={order} onChange={e => { setOrder(e.target.value); reset(); }}>
        <option value="priority">Priorités et rappels</option><option value="oldest">Plus anciens contrôles</option>
        <option value="latest">Derniers contrôles</option><option value="new">Nouvelles fiches</option>
      </select></label>
    </div>
    <div className={css.filters}>{(Object.keys(filters) as Filter[]).map(k =>
      <button key={k} aria-pressed={filter === k} onClick={() => { setFilter(k); reset(); }}>{filters[k]} <b>{k === "all" ? rows.length : rows.filter(r => r.state === k).length}</b></button>)}</div>
    <div className={css.tools}>
      {running ? <button className={css.primary} onClick={() => controller.current?.abort()}>Arrêter la lecture</button>
        : <button className={css.primary} disabled={!nextBatch.length || !now} onClick={() => run(nextBatch.map(row => row.deal))}><RefreshCw size={17}/>
          {nextBatch.length ? "Lire " + nextBatch.length + (nextBatch.length > 1 ? " fiches" : " fiche") : "Aucune lecture en attente"}</button>}
      <button onClick={() => { setMerchant("all"); setFilter("all"); setQuery(""); setOrder("priority"); reset(); }}>Réinitialiser les filtres</button>
      {visible.some(row => row.check) && <button onClick={copyReport} disabled={!!running} title="Copier les relevés visibles avec les notes et les liens"><Copy size={17}/> Copier le bilan</button>}
      {pending.length > 0 && <button onClick={onReview}><ClipboardList size={18}/> Voir le lot ({pending.length})</button>}
    </div>
    {copyText && <label>Bilan à copier manuellement<textarea readOnly rows={5} value={copyText} onFocus={event => event.currentTarget.select()}/></label>}
    <p className={css.help} role="status">{progress || "Lecture par groupes de 5 parmi les fiches compatibles à contrôler. Relevés locaux à renouveler après 24 h. Aucune publication automatique."}</p>
    {storageError && <p role="alert">Sauvegarde locale indisponible. Tes relevés risquent de disparaître en quittant la page.</p>}
    <div className={css.grid}>
      <div>
        <div className={css.list} ref={list} aria-label="Résultats hors Amazon">
          {visible.map(({ deal, state, check, attention }) => <button key={deal.slug} aria-pressed={deal.slug === focus?.deal.slug}
            onClick={() => select(deal.slug)}>
            <span className={css.topline}><b>{deal.merchant}</b><span className={css[state]}>{deal.slug === running ? "Lecture…" : states[state]}</span></span>
            <span className={css.title}>{deal.title}</span>
            <span className={css.bottomline}>{deal.price}{check?.priceCents ? " → " + euros(check.priceCents) : ""}
              {check ? " · " + (check.method === "manual" ? "Saisie" : "Page") + " · " + timestamp(check.checkedAt) : !deal.canRead ? " · Manuel" : ""}
              {attention ? " · Prioritaire" : ""}</span>
          </button>)}
          {!visible.length && <p>Aucune fiche dans ce filtre. Choisis « Toutes » ou change de marchand.</p>}
        </div>
      </div>
      <article className={css.detail} ref={detail}>
        {focus ? <>
          <div className={css.topline}><strong><Store size={18}/> {focus.deal.merchant}</strong>
            <button disabled={!following || following === focus} onClick={() => select(following.deal.slug, true)}>Suivante <ArrowRight size={16}/></button>
          </div>
          {index < 0 && <p className={css.help}>Cette fiche a changé de statut et a quitté le filtre sélectionné.</p>}
          <h2>{focus.deal.title}</h2>
          <div className={css.tools}>
            <a className={css.primary} href={"/go/" + (focus.deal.affiliateAlias || focus.deal.slug)} target="_blank" rel="nofollow sponsored noopener">Ouvrir chez {focus.deal.merchant} <ExternalLink size={16}/></a>
            <a target="_blank" rel="noopener" href={"/article/" + focus.deal.slug}>Voir l’article <ExternalLink size={15}/></a>
          </div>
          <OfferButtons slug={focus.deal.slug} disabled={!!running}/>
          <Review key={focus.deal.slug + (focus.check?.checkedAt || "")} {...focus}
            lastRecord={records[focus.deal.slug]} busy={!!running || !now} link={links[focus.deal.slug]} reminder={reminders[focus.deal.slug]}
            pending={pending.some(item => item.slug === focus.deal.slug)}
            read={() => { setSelection(focus.deal.slug); run([focus.deal]); }}
            save={record => { setSelection(focus.deal.slug); save(focus.deal, record); setInfo("Relevé enregistré dans ce navigateur."); }}
            prepare={price => setInfo(onPrepare(focus.deal, price))} edit={() => onEdit(focus.deal)}/>
          {info && <p className={css.notice} role="status">{info}</p>}
        </> : <p>Sélectionne une fiche à contrôler.</p>}
      </article>
    </div>
  </section>;
}
function Review({ deal, check, state, lastRecord, busy, pending, link, reminder, read, save, prepare, edit }: {
  deal: CockpitDeal; check?: CheckRecord; state: ReviewState; lastRecord?: CheckRecord;
  busy: boolean; pending: boolean; link?: LinkHealth; reminder?: string;
  read: () => void; save: (record: CheckRecord) => void; prepare: (price: string) => void; edit: () => void;
}) {
  const [amount, setAmount] = useState(check?.priceCents ? euros(check.priceCents) : "");
  const [stock, setStock] = useState<Stock | "">(check?.method === "manual" ? check.stock : "");
  const [note, setNote] = useState(lastRecord?.note || "");
  const delta = difference(deal, check);
  const cents = priceCents(amount);
  const old = priceCents(deal.price);
  const ended = offerHasEnded(deal.endDate);
  const changed = check?.method === "manual" && check.stock === "in" && !!delta;
  const edited = cents !== check?.priceCents || stock !== check?.stock || note !== (check?.note || "");
  return <>
    <div className={css.prices}>
      <div>Prix publié<b>{deal.price}</b></div>
      <div>{check?.method === "manual" ? "Prix saisi" : "Prix marchand"}<b>{check?.priceCents ? euros(check.priceCents) : "—"}</b></div>
      <div>Écart<b>{delta !== undefined ? (delta > 0 ? "+" : "") + euros(delta) : "—"}</b></div>
    </div>
    {old && delta ? <p className={css.help}>{delta > 0 ? "Hausse" : "Baisse"} de {Math.abs(delta / old * 100).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} % par rapport à ton article.</p> : null}
    {check ? <div className={css.reading}>
      <span className={css[state]}>{states[state]}</span> <b>{stockLabels[check.stock]}</b>
      <p>{check.method === "manual" ? "Contrôle manuel" : "Lecture automatique"} · {timestamp(check.checkedAt)}{check.host ? " · " + check.host : ""}</p>
      {check.product && <p>{check.product}</p>}
      <p>{check.message}</p>
    </div> : lastRecord ? <p className={css.help}>Ancien relevé du {timestamp(lastRecord.checkedAt)}. Contrôle à renouveler.</p> : null}
    {deal.canRead && check?.method !== "manual" ? <button className={css.read} disabled={busy} onClick={read}>
      <RefreshCw size={17}/> {check ? "Relire la fiche produit" : "Lire le prix et le stock"}</button> :
      !deal.canRead && <p className={css.help}>Lien court ou page incompatible. Utilise « Ouvrir chez {deal.merchant} » puis reporte ce que tu vois.</p>}
    {deal.endDate && <p className={ended ? css.notice : css.help}>Fin annoncée le {formatOfferEnd(deal.endDate)}{ended ? " · Date dépassée, fin à vérifier" : ""}</p>}
    {reminder && <p>Rappel prévu le {new Date(reminder + "T12:00:00").toLocaleDateString("fr-FR")}</p>}
    {link?.checkedAt && <p className={css.help}>Dernier test du lien le {timestamp(link.checkedAt)} · {link.ok ? "accessible" : "accès à vérifier"}{link.status ? " (HTTP " + link.status + ")" : ""}</p>}
    <form className={css.form} onSubmit={event => {
      event.preventDefault();
      if (busy || !stock || (stock === "in" && !cents) || (amount.trim() && !cents)) return;
      save({ version: versionOf(deal), method: "manual", checkedAt: new Date().toISOString(), priceCents: cents, stock,
        note: note.trim(), message: stock === "unknown" ? "Disponibilité à confirmer." : stock === "out" ? "Rupture constatée. La fiche reste active."
          : !old ? "Prix publié à vérifier." : ended ? "Vérifie la date de fin." : cents === old ? "Prix et stock confirmés manuellement." : "Écart confirmé manuellement." });
    }}>
      <h3>Mon contrôle chez le marchand</h3>
      <p>Vérifie la référence, le vendeur, le magasin, les conditions du code promo et le prix au panier.</p>
      <div className={css.fields}>
        <label>Prix constaté (€)<input inputMode="decimal" value={amount} placeholder="Ex. 19,90" onChange={e => setAmount(e.target.value)}/></label>
        <label>Stock constaté<select value={stock} onChange={e => setStock(e.target.value as Stock)}>
          <option value="">Choisir…</option><option value="in">En stock</option><option value="out">Indisponible</option><option value="unknown">À vérifier</option>
        </select></label>
      </div>
      {amount.trim() && !cents ? <p role="alert">Entre un seul prix en euros, par exemple 19,90.</p> : null}
      <label>Note personnelle (facultative)<input value={note} maxLength={240} placeholder="Code, taille, magasin, motif…" onChange={e => setNote(e.target.value)}/></label>
      <button className={css.primary} disabled={busy || !stock || (stock === "in" && !cents) || Boolean(amount.trim() && !cents)}><Check size={18}/>{stock === "unknown" ? "Garder à vérifier" : "Enregistrer mon contrôle"}</button>
    </form>
    {pending ? <p className={css.notice}>Une modification est déjà dans ton lot pour cette fiche. Elle est conservée.</p> :
      changed && check.priceCents && !ended ? <>
        <p>Relis aussi la remise, le titre et les conditions avant de publier le lot.</p>
        <button className={css.read} disabled={busy || edited} onClick={() => prepare(euros(check.priceCents!))}>Ajouter le prix au lot sans remonter</button>
      </> : null}
    <button className={css.editor} onClick={edit}>Voir la fiche et les rappels <ArrowRight size={16}/></button>
  </>;
}
