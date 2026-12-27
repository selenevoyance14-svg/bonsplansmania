"use client";

import {reviewMessage, type PriceReview} from "@/lib/price-review";
import dynamic from "next/dynamic";
import VisitorSearch from "./VisitorSearch"
import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { Flag, Ticket, AlertTriangle, Archive, ArrowDown, ArrowUp, CalendarClock, Check, ChevronDown, ExternalLink, ImageOff, Link2Off, LoaderCircle, RefreshCw, Search, ShoppingBag, Tag } from "lucide-react";
import { ActionContext, AttentionList, OfferButtons, OfferDialog, useReports } from "./OfferActions";
import { endReasons, isParticipation } from "@/lib/offer-closure";
import { offerHasEnded, reviewDeal, formatOfferEnd, type OfferEndEvidence } from "@/lib/deal-archive";
import styles from "./cockpit.module.css";
import { activeProductDeals, productMerchantOptions, merchantKey } from "@/lib/admin-product-deals";
import OfferTriage from "./OfferTriage";
import type { TriageOffer } from "@/lib/offer-triage";
import MerchantChecks from "./MerchantChecks";
import { outsideAmazon } from "@/lib/merchant-check";
import { readAdminResponse } from "@/lib/read-admin-response";

export type DealStatus = "ok" | "scheduled" | "due" | "unchecked" | "unavailable" | "missing-image" | "missing-price" | "price-check" | "missing-link" | "expiring";
export type CockpitDeal = OfferEndEvidence & { priceReview?: PriceReview; endVersion?: string; archiveReason?: string; slug: string; title: string; merchant: string; productRecord?: boolean; metadataIssue?: string; publishedAt?: string; activeRecord?: boolean; category: string; price: string; updated: string; image: string; status: DealStatus; onHomepage?: boolean; amazonAsin?: string; affiliateAlias?: string; hasLink?: boolean; canRead?: boolean; destinationId?: string; endDate?: string };
export type CockpitSummary = { totalActive: number; totalCodes: number; totalArchived: number; displayed: number };
type AmazonOffer = { title?: string | null; image?: string | null; price?: string | null; oldPrice?: string | null; savingsPercent?: number | null; availability?: string | null; inStock?: boolean; checkedAt?: string; error?: string };
type LinkMonitor = { slug?: string; ok?: boolean; status?: number; checkedAt?: string | null; error?: string };
type PriceDrop = { slug: string; asin: string; title?: string; price: number; displayPrice: string; previousPrice?: number; change?: number; changePercent?: number; checkedAt: string };
type PendingChange = { slug: string; title: string; action: "update" | "raise" | "archive" | "restore"; price: string };

const normalizeSearch = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
type Section = "watch" | "events" | "reports" | "triage" | "merchant-checks" | "archive" | "review" | "archived" | "deals" | "codes" | "homepage" | "price-drops" | "products";
const actionLabels = { update: "Mettre à jour", raise: "Mettre à jour et remonter", archive: "Archiver", restore: "Restaurer" };
const PAGE_SIZE = 50;
const categoryLabels: Record<string, string> = { "bon-plan": "Bons plans", "bon-plan-beaute": "Bons plans beauté", "box-beaute": "Box beauté", "code-promo": "Codes promo", "concours": "Concours", "test-gratuit": "Tests produits", "calendrier-avent": "Calendriers" };

// Only successful server writes get a receipt. A new article revision supersedes it.
const ARCHIVE_KEY="bonsplansmania:archives-confirmees:v1";
type ArchiveReceipt={version:string;expired:boolean;time:number;reason?:string};
function receipts():Record<string,ArchiveReceipt>{
  const stored=JSON.parse(localStorage.getItem(ARCHIVE_KEY)||"{}");
  return Object.fromEntries(Object.entries(stored as Record<string,ArchiveReceipt>).filter(([,r])=>
    r && typeof r.expired==="boolean" && typeof r.version==="string" && Number.isFinite(r.time) &&
    (!r.reason||typeof r.reason==="string") && r.time<=Date.now() && Date.now()-r.time<86400000));
}

const REMINDERS_KEY = "bonsplansmania:deal-reminders";
function readReminders(): Record<string, string> {
  const values = JSON.parse(localStorage.getItem(REMINDERS_KEY) || "{}");
  if (!values || typeof values !== "object" || Array.isArray(values)) throw new Error("Rappels illisibles");
  return values;
}

const PENDING_CHANGES_KEY = "bonsplansmania:pending-changes";
const statusLabel: Record<DealStatus, string> = { ok: "À jour", scheduled: "Contrôle programmé", due: "À contrôler aujourd’hui", unchecked: "Non contrôlé", unavailable: "Indisponible", "missing-image": "Image manquante", "missing-price": "Prix manquant", "price-check": "Prix à contrôler", "missing-link": "Lien inaccessible", expiring: "Expire bientôt" };

function currentStatus(deal: CockpitDeal, amazonOffer?: AmazonOffer, linkResult?: LinkMonitor, reminder?: string): DealStatus {
  if (reminder) return reminder <= new Date().toLocaleDateString("sv-SE") ? "due" : "scheduled";
  if (["missing-image", "missing-price", "missing-link"].includes(deal.status)) return deal.status;
  if (deal.amazonAsin) {
    if (!amazonOffer) return "price-check";
    if (amazonOffer.inStock === false || /indisponible/i.test(amazonOffer.availability || "")) return "unavailable";
    if (!amazonOffer.price) return "missing-price";
  } else {
    if (!linkResult) return "unchecked";
    if (!linkResult.checkedAt) return "unchecked";
    if (linkResult.ok === false) return "missing-link";
    if (deal.productRecord && outsideAmazon(deal)) return "price-check";
  }
  if (!deal.endDate) return deal.status === "expiring" ? "ok" : deal.status;
  const remainingDays = (new Date(`${deal.endDate}T23:59:59`).getTime() - Date.now()) / 86_400_000;
  return remainingDays >= 0 && remainingDays <= 7 ? "expiring" : "ok";
}

export default function DealsCockpit({ initialDeals, summary, initialNow, preview = false, triage }: { triage?: TriageOffer[]; initialDeals: CockpitDeal[]; summary: CockpitSummary; initialNow: string; preview?: boolean }) {
  const [actionPending, setActionPending] = useState<"publish" | null>(null);
  const [now, setNow] = useState(initialNow);
  const [archiveOverrides, setArchiveOverrides] = useState<Record<string, boolean>>({});
  const [endRequest,openEnd] = useState<{slug:string;view:"end"|"codex"}>();
  const [reasons,remember] = useState<Record<string,string>>({});
  useEffect(()=>{
    function sync(){
      try{
        const saved=receipts();
        const overrides:Record<string,boolean>={}, labels:Record<string,string>={};
        for(const {slug,endVersion} of initialDeals){
          const record=saved[slug];
          if(!endVersion||record?.version!==endVersion)continue;
          overrides[slug]=record.expired;
          if(record.reason)labels[slug]=record.reason;
        }
        setArchiveOverrides(overrides);
        remember(labels);
      }catch{ /* The deployed list remains authoritative if local storage is unavailable. */ }
    }
    function onStorage(e:StorageEvent){if(!e.key||e.key===ARCHIVE_KEY)sync()}
    queueMicrotask(sync);
    window.addEventListener("storage",onStorage);
    return ()=>window.removeEventListener("storage",onStorage);
  },[initialDeals]);
  function recordArchives(changes:{slug:string;action:string;reason?:string}[]){
    const updated:Record<string,boolean>={}, labels:Record<string,string>={}, saved:Record<string,ArchiveReceipt>={};
    for(const {slug,action,reason} of changes){
      if(action!=="archive"&&action!=="restore")continue;
      const version=initialDeals.find(d=>d.slug===slug)?.endVersion;
      updated[slug]=action==="archive";
      if(reason)labels[slug]=reason;
      if(version)saved[slug]={version,time:Date.now(),expired:updated[slug],reason};
    }
    if(!Object.keys(updated).length)return;
    setArchiveOverrides(current=>({...current,...updated}));
    remember(current=>({...current,...labels}));
    try{localStorage.setItem(ARCHIVE_KEY,JSON.stringify({...receipts(),...saved}))}
    catch{ /* A storage error does not invalidate a successful publication. */ }
  }
  const {reports,save:saveReport,error:reportError}=useReports();
  const [checked, setChecked] = useState<string[]>([]);
  const dialogRef = useRef<HTMLElement>(null);
  const [confirmation, setConfirmation] = useState<PendingChange[] | null>(null);
  useEffect(() => {
    if (!confirmation) return;
    const previous = document.activeElement as HTMLElement | null;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !actionPending) { setConfirmation(null); return; }
      if (event.key !== "Tab") return;
      const focusable = dialogRef.current?.querySelectorAll<HTMLElement>('a[href],button:not(:disabled),input:not(:disabled)');
      if (!focusable?.length) return;
      const first = focusable[0], last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("keydown", onKey); previous?.focus(); };
  }, [confirmation, actionPending]);
  const effectiveDeals = useMemo(() => initialDeals.map((deal) => ({ ...deal, archiveReason:reasons[deal.slug] || deal.archiveReason, expired: archiveOverrides[deal.slug] ?? deal.expired })), [initialDeals, archiveOverrides, reasons]);
  const endItem = endRequest && effectiveDeals.find(d=>d.slug===endRequest.slug);
  const eventItems=effectiveDeals.filter(d=>isParticipation(d.category)&&!d.expired&&!offerHasEnded(d.endDate,new Date(now)));
  const reportedItems=effectiveDeals.filter(d=>!d.expired&&Object.hasOwn(reports,d.slug));
  const tracked = useMemo(() => triage?.filter(offer => !archiveOverrides[offer.slug]) || [], [triage,archiveOverrides]);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"all" | "issues" | DealStatus>("all");
  const [menuOpen, setMenuOpen] = useState(false);
  const [section, setSection] = useState<Section>(triage ? "triage" : "products");
  const [merchant, setMerchant] = useState("all");
  const [category, setCategory] = useState("all");
  const [sort, setSort] = useState("default");
  const [page, setPage] = useState(1);
  const filterKey = [query, merchant, category, status, section, sort].join("|");
  const [previousFilterKey, setPreviousFilterKey] = useState(filterKey);
  if (filterKey !== previousFilterKey) {
    setPreviousFilterKey(filterKey);
    setPage(1);
  }
  const [selected, setSelected] = useState<string | null>(initialDeals[0]?.slug || null);
  const [amazonState, setAmazonState] = useState<{ asin?: string; offer?: AmazonOffer }>({});
  const [linkResults, setLinkResults] = useState<Record<string, LinkMonitor>>({});
  const [reminders, setReminders] = useState<Record<string, string>>({});
  const [reminderError, setReminderError] = useState("");
  const [toast, setToast] = useState("");
  const [manualPrices, setManualPrices] = useState<Record<string, string>>({});
  const [priceDrops, setPriceDrops] = useState<Record<string, PriceDrop>>({});
  const [beautyOpen, setBeautyOpen] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [showLogin, setShowLogin] = useState(false);
  const [password, setPassword] = useState("");
  const [affilaePending, setAffilaePending] = useState(false);
  const [affilaeMessage, setAffilaeMessage] = useState("");
  const [actionError, setActionError] = useState("");
  const [pendingChanges, setPendingChanges] = useState<PendingChange[]>([]);
  const merchants = useMemo(() => productMerchantOptions(effectiveDeals), [effectiveDeals]);
  const products = useMemo(() => activeProductDeals(effectiveDeals), [effectiveDeals]);
  const priceAlerts = useMemo(() => effectiveDeals.flatMap(deal => {
    if (deal.expired || deal.amazonAsin || !deal.priceReview) return [];
    const reason = reviewMessage(deal.priceReview, deal.merchant, Date.parse(now), deal.endDate);
    return reason ? [{ slug:deal.slug, title:deal.title, reason }] : [];
  }), [effectiveDeals,now]);
  const merchantDeals = useMemo(() => products.filter(outsideAmazon), [products]);
  const [monitorError, setMonitorError] = useState(false);
  const metadataIssues = effectiveDeals.filter((deal) => !deal.expired && deal.metadataIssue);
  const statusFor = (deal: CockpitDeal) => currentStatus(deal, amazonState.asin === deal.amazonAsin ? amazonState.offer : undefined, linkResults[deal.slug], reminders[deal.slug]);
  const reviewFor = (deal: CockpitDeal) => reviewDeal(deal, deal.status === "missing-link" ? { ok: false } : linkResults[deal.slug], new Date(now));
  const liveDeals = effectiveDeals.filter((deal) => !deal.expired);
  const archiveCount = liveDeals.filter((deal) => reviewFor(deal).group === "archive").length;
  const reviewCount = liveDeals.filter((deal) => reviewFor(deal).group === "review").length;
  const archivedCount = effectiveDeals.length - liveDeals.length;
  const searchTerms = normalizeSearch(query.trim().replace(/^https?:\/\/[^/]+\/article\//, "")).split(/\s+/).filter(Boolean);
  const filtered = (section === "products" ? products : section === "archived" ? effectiveDeals : liveDeals).filter((deal) => {
    const text = normalizeSearch(`${deal.title} ${deal.merchant} ${deal.slug} ${deal.amazonAsin || ""}`);
    return searchTerms.every((term) => text.includes(term))
      && (category === "all" || deal.category === category)
      && (section === "products" ? true : section === "archive" ? reviewFor(deal).group === "archive"
        : section === "review" ? reviewFor(deal).group === "review"
        : section === "archived" ? Boolean(deal.expired)
        : section === "deals" ? true
        : (section === "codes" ? deal.category === "code-promo" : section === "homepage" ? deal.onHomepage : Boolean(priceDrops[deal.slug])))
      && (status === "all" || (status === "issues" ? !["ok", "scheduled"].includes(statusFor(deal)) : statusFor(deal) === status))
      && (merchant === "all" || merchantKey(deal.merchant) === merchant);
  });
  if (section === "products" && sort === "default") filtered.sort((a, b) => (b.publishedAt || b.updated).localeCompare(a.publishedAt || a.updated) || a.slug.localeCompare(b.slug));
  if (sort === "published-oldest") filtered.sort((a, b) => (a.publishedAt || a.updated).localeCompare(b.publishedAt || b.updated) || a.slug.localeCompare(b.slug));
  if (sort === "oldest") filtered.sort((a, b) => a.updated.localeCompare(b.updated) || a.slug.localeCompare(b.slug));
  if (sort === "recent") filtered.sort((a, b) => b.updated.localeCompare(a.updated) || a.slug.localeCompare(b.slug));
  if (sort === "title") filtered.sort((a, b) => a.title.localeCompare(b.title, "fr"));
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const visibleDeals = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const active = section === "watch" || section === "events" || section === "reports" || section === "merchant-checks" || section === "triage" ? undefined : visibleDeals.find((deal) => deal.slug === selected) || visibleDeals[0];
  const liveStatuses = liveDeals.map(statusFor);
  const issueCount = liveStatuses.filter((dealStatus) => !["ok", "scheduled"].includes(dealStatus)).length;
  const amazonOffer = active?.amazonAsin && amazonState.asin === active.amazonAsin ? amazonState.offer || null : null;
  const amazonLoading = Boolean(active?.amazonAsin && amazonState.asin !== active.amazonAsin);
  const linkResult = active ? linkResults[active.slug] : undefined;
  const activePriceDrop = active ? priceDrops[active.slug] : undefined;
  const detectedPrice = active?.amazonAsin && amazonState.asin === active.amazonAsin
    ? amazonState.offer?.price || active.price
    : active?.price || "";
  const editablePrice = active
    ? manualPrices[active.slug] ?? (detectedPrice === "Non renseigné" || detectedPrice === "Prix Amazon en direct" ? "" : detectedPrice)
    : "";

  useEffect(() => {
    if (preview) return;
    const timer = window.setInterval(() => setNow(new Date().toISOString()), 30000);
    return () => window.clearInterval(timer);
  }, [preview]);

  useEffect(() => {
    fetch("/api/admin/session", { credentials: "same-origin" })
      .then((response) => response.json() as Promise<{ authenticated?: boolean }>)
      .then((payload) => setAuthenticated(Boolean(payload.authenticated)))
      .catch(() => setAuthenticated(false));
  }, []);

  useEffect(() => {
    function reload(event?: StorageEvent) {
      if (event && event.key !== REMINDERS_KEY && event.key !== null) return;
      try { setReminders(readReminders()); } catch { /* Ne pas effacer des rappels illisibles. */ }
    }
    queueMicrotask(reload);
    window.addEventListener("storage", reload);
    return () => window.removeEventListener("storage", reload);
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem(PENDING_CHANGES_KEY);
    if (!saved) return;
    queueMicrotask(() => {
      try { const stored = JSON.parse(saved); if (!Array.isArray(stored)) throw new Error("Lot invalide"); setPendingChanges(stored.filter((item: PendingChange) => initialDeals.some((deal) => deal.slug === item.slug) && ["update", "raise", "archive", "restore"].includes(item.action))); } catch { localStorage.removeItem(PENDING_CHANGES_KEY); }
    });
  }, [initialDeals]);

  function saveReminder(slug: string, date?: string) {
    try {
      // Conserver les rappels créés dans d’autres onglets depuis l’ouverture de la fiche.
      const next = readReminders();
      if (date) next[slug] = date; else delete next[slug];
      localStorage.setItem(REMINDERS_KEY, JSON.stringify(next));
      setReminders(next);
      setReminderError("");
    } catch {
      setReminderError(slug);
    }
  }

  function scheduleIn(slug: string, days: number) {
    const date = new Date();
    date.setDate(date.getDate() + days);
    saveReminder(slug, date.toLocaleDateString("sv-SE"));
  }

  function threeWeekButton(slug: string) {
    return <button type="button" onClick={() => scheduleIn(slug, 21)}>
      <CalendarClock size={16} aria-hidden="true"/> Dans 3 semaines
    </button>;
  }

  function reminderStatus(slug: string) {
    const date = reminders[slug];
    return <>
      {date && <p className={styles.reminderDate} role="status">
        <span>Prochain contrôle le <strong>{new Date(date + "T12:00:00").toLocaleDateString("fr-FR")}</strong></span>
        <button type="button" onClick={() => saveReminder(slug)}>Annuler</button>
      </p>}
      {reminderError === slug && <p role="alert">Rappel non modifié. Vérifie le stockage de ce navigateur.</p>}
    </>;
  }

  function quickReminder(slug: string) {
    return <div className={styles.quickReminder}>
      {(!reminders[slug] || reminders[slug] <= new Date().toLocaleDateString("sv-SE")) && threeWeekButton(slug)}
      {reminderStatus(slug)}
    </div>;
  }

  async function copyAction(action: "update" | "raise" | "archive" | "restore") {
    if (!active) return;
    const articleUrl = `https://bonsplansmania.fr/article/${active.slug}`;
    const priceInstruction = editablePrice.trim() ? ` avec le prix ${editablePrice.trim()}` : "";
    const request = action === "archive"
      ? `${articleUrl} archive cette offre et retire-la des pages de bons plans actifs (elle doit rester dans les archives)`
      : action === "raise"
        ? `${articleUrl} mets cette offre à jour${priceInstruction} et remonte-la`
        : `${articleUrl} mets cette offre à jour${priceInstruction} sans la remonter`;

    try {
      await navigator.clipboard.writeText(request);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = request;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      textarea.remove();
    }
    setToast("Demande copiée : colle-la dans Codex pour l’appliquer au site.");
    window.setTimeout(() => setToast(""), 4500);
  }

  function queueAction(action: "update" | "raise" | "archive" | "restore") {
    if (!active) return;
    if (action === "archive" && reviewFor(active).group !== "archive") return;
    const change: PendingChange = { slug: active.slug, title: active.title, action, price: editablePrice.trim() };
    const next = [...pendingChanges.filter((item) => item.slug !== active.slug), change];
    setPendingChanges(next);
    localStorage.setItem(PENDING_CHANGES_KEY, JSON.stringify(next));
    setToast(action === "archive" ? "Archivage ajouté au lot." : action === "raise" ? "Mise à jour et remontée ajoutées au lot." : "Mise à jour ajoutée au lot.");
    window.setTimeout(() => setToast(""), 3500);
  }

  function preparePrice(deal: CockpitDeal, price: string): string {
    if (actionPending || pendingChanges.length >= 100) return "Lot en cours ou complet. Vérifie ton lot avant de continuer.";
    if (pendingChanges.some(change => change.slug === deal.slug)) return "Cette fiche est déjà dans ton lot.";
    try {
      const current = JSON.parse(localStorage.getItem(PENDING_CHANGES_KEY) || "[]");
      if (JSON.stringify(current) !== JSON.stringify(pendingChanges)) return "Le lot a changé dans un autre onglet. Actualise la page avant de continuer.";
      const next: PendingChange[] = [...pendingChanges, { slug: deal.slug, title: deal.title, action: "update", price }];
      localStorage.setItem(PENDING_CHANGES_KEY, JSON.stringify(next));
      setPendingChanges(next);
      return "Prix ajouté au lot sans remontée. Publication à confirmer séparément.";
    } catch { return "Impossible de sauvegarder le lot dans ce navigateur."; }
  }

  function removePending(slug: string) {
    const next = pendingChanges.filter((change) => change.slug !== slug);
    setPendingChanges(next);
    localStorage.setItem(PENDING_CHANGES_KEY, JSON.stringify(next));
  }

  function reviewPending() {
    if (!pendingChanges.length || actionPending) return;
    setActionError("");
    setConfirmation(pendingChanges.map((item) => ({ ...item })));
  }

  function queueChecked() {
    const additions: PendingChange[] = effectiveDeals.filter((deal) => checked.includes(deal.slug) && reviewFor(deal).group === "archive").map((deal) => ({ slug: deal.slug, title: deal.title, action: "archive", price: "" }));
    if (!additions.length) return;
    if (additions.length + pendingChanges.length > 100) { setActionError("Limite de 100 modifications par lot."); return; }
    const next = [...pendingChanges.filter((item) => !additions.some((deal) => deal.slug === item.slug)), ...additions];
    setPendingChanges(next);
    localStorage.setItem(PENDING_CHANGES_KEY, JSON.stringify(next));
    setConfirmation(next.map((item) => ({ ...item })));
    setActionError("");
  }

  async function publishPending() {
    if (!confirmation?.length || actionPending) return;
    const confirmedChanges = confirmation;
    if (confirmedChanges.some((change) => change.action === "archive" && (!effectiveDeals.find((deal) => deal.slug === change.slug) || reviewFor(effectiveDeals.find((deal) => deal.slug === change.slug)!).group !== "archive"))) {
      setActionError("Une fiche doit être revérifiée. Aucun archivage effectué."); return;
    }
    if (!authenticated) { setActionError(""); setConfirmation(null); setShowLogin(true); return; }
    setActionPending("publish");
    setActionError("");
    try {
      const response = await fetch("/api/admin/deal-action", {
        method: "POST", signal: AbortSignal.timeout(30000),
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmed: true, changes: confirmedChanges.map(({ slug, action, price }) => ({ slug, action, price })) }),
      });
      const payload = await readAdminResponse<{ ok?:boolean; count?:number; message?: string; error?: string; commit?: string; reviewSlugs?: string[] }>(response);
      if (response.status === 401) {
        setAuthenticated(false);
        setShowLogin(true);
        throw new Error("Ta session a expiré. Reconnecte-toi.");
      }
      if (payload.reviewSlugs?.length) setLinkResults((current) => ({ ...current, ...Object.fromEntries(payload.reviewSlugs!.map((slug) => [slug, { ok: false, error: "Source à vérifier" }])) }));
      if (!response.ok || !payload.ok || !payload.commit || payload.count!==confirmedChanges.length)
        throw new Error(payload.error || "Publication non confirmée. Ton lot est conservé.");
      setToast(`${payload.message || "Publication lancée."}${payload.commit ? ` Commit ${payload.commit}.` : ""}`);
      recordArchives(confirmedChanges);
      setChecked([]);
      setConfirmation(null);
      setPendingChanges([]);
      localStorage.removeItem(PENDING_CHANGES_KEY);
      window.setTimeout(() => setToast(""), 7000);
    } catch (error) {
      setActionError(error instanceof Error && error.name!=="TimeoutError" ? error.message : "Publication non confirmée. Ton lot est conservé. Vérifie le site avant de réessayer.");
    } finally {
      setActionPending(null);
    }
  }

  async function testAffilae() {
    if (affilaePending) return;
    if (!authenticated) { setShowLogin(true); return; }
    setAffilaePending(true);
    setAffilaeMessage("");
    try {
      const response = await fetch("/api/admin/affilae?resource=profiles&check=1", { credentials: "same-origin", cache: "no-store" });
      const payload = await readAdminResponse<{ error?: string; upstreamStatus?: number; connected?: boolean }>(response);
      if (response.status === 401) {
        setAuthenticated(false);
        setShowLogin(true);
      }
      if (!response.ok) throw new Error(`${payload.error || "Le test Affilae a échoué."}${payload.upstreamStatus ? ` (Affilae HTTP ${payload.upstreamStatus})` : ""}`);
      if (payload.connected !== true) throw new Error("La réponse ne confirme pas la connexion Affilae.");
      setAffilaeMessage("Connexion Affilae réussie : la clé permet de consulter ton compte.");
    } catch (error) {
      setAffilaeMessage(error instanceof Error ? error.message : "Test Affilae impossible.");
    } finally { setAffilaePending(false); }
  }

  async function login(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setActionError("");
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const payload = await readAdminResponse<{ authenticated?: boolean; error?: string }>(response);
      if (!response.ok || !payload.authenticated) throw new Error(payload.error || "Connexion impossible.");
      setAuthenticated(true);
      setShowLogin(false);
      setPassword("");
      setToast("Connexion administrateur activée pour 12 heures.");
      window.setTimeout(() => setToast(""), 4500);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Connexion impossible.");
    }
  }

  useEffect(() => {
    if (preview || !active?.amazonAsin || window.location.hash === "#hors-amazon") return;
    const controller = new AbortController();
    fetch(`/api/amazon/${active.amazonAsin}`, { signal: controller.signal })
      .then(async (response) => ({ ok: response.ok, body: await response.json() as AmazonOffer }))
      .then(({ ok, body }) => setAmazonState({ asin: active.amazonAsin, offer: ok ? body : { error: body.error || "Prix indisponible" } }))
      .catch((error: Error) => { if (error.name !== "AbortError") setAmazonState({ asin: active.amazonAsin, offer: { error: "Vérification momentanément indisponible" } }); });
    return () => controller.abort();
  }, [active?.amazonAsin, preview]);

  useEffect(() => {
    if (preview) return;
    const slugs = initialDeals.filter(deal => !deal.expired && !isParticipation(deal.category) && outsideAmazon(deal) && deal.status !== "missing-link").map(deal => deal.slug);
    if (!slugs.length) return;
    const controller = new AbortController();
    const batches = Array.from({ length: Math.ceil(slugs.length / 100) }, (_, index) => slugs.slice(index * 100, index * 100 + 100));
    async function readStatuses() {
      while (batches.length && !controller.signal.aborted) {
        const batch = batches.shift()!;
        try {
          const response = await fetch(`https://bonsplansmania-alerts.selenevoyance14.workers.dev/monitoring/statuses?slugs=${encodeURIComponent(batch.join(","))}`, { signal: controller.signal });
          if (!response.ok) throw new Error();
          const page = await response.json() as { results?: Record<string, LinkMonitor> };
          if (!page.results) throw new Error();
          if (!controller.signal.aborted) setLinkResults(current => ({ ...current, ...page.results }));
        } catch { if (!controller.signal.aborted) setMonitorError(true); }
      }
    }
    for (let i = 0; i < 3; i++) void readStatuses();
    return () => controller.abort();
  }, [initialDeals, preview]);

  useEffect(() => {
    const controller = new AbortController();
    if (preview) return;
    fetch("https://bonsplansmania-alerts.selenevoyance14.workers.dev/monitoring/amazon-price-drops", { signal: controller.signal })
      .then((response) => response.json() as Promise<{ drops?: PriceDrop[] }>)
      .then((payload) => setPriceDrops(Object.fromEntries((payload.drops || []).map((drop) => [drop.slug, drop]))))
      .catch((error: Error) => { if (error.name !== "AbortError") setPriceDrops({}); });
    return () => controller.abort();
  }, [preview]);

  useEffect(() => {
    function fromHash() {
      if (window.location.hash === "#surveillance-prix") setSection("watch");
      else if (window.location.hash === "#hors-amazon") setSection("merchant-checks");
      else setSection(previous => previous === "merchant-checks" || previous === "watch" ? (triage ? "triage" : "products") : previous);
    }
    queueMicrotask(fromHash);
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, [triage]);

  const liveImage = amazonOffer?.image || active?.image;
  function showSection(nextSection: Section) {
    if (nextSection === "watch" || section === "watch" || nextSection === "merchant-checks" || section === "merchant-checks") {
      window.history.replaceState(null, "", window.location.pathname + window.location.search + (nextSection === "watch" ? "#surveillance-prix" : nextSection === "merchant-checks" ? "#hors-amazon" : ""));
      window.scrollTo(0, 0);
    }
    setMenuOpen(false);
    setSection(nextSection);
    setCategory("all");
    setQuery("");
    setStatus("all");
    setMerchant("all");
    setSelected(null);
  }
  const loginForm = <>
        {showLogin ? <form className={styles.loginBox} onSubmit={login}><label>Mot de passe administrateur<input type="password" autoFocus value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password"/></label><div><button type="button" onClick={() => { setShowLogin(false); setActionError(""); }}>Annuler</button><button type="submit">Se connecter</button></div></form> : null}
        {showLogin && actionError ? <p role="alert">{actionError}</p> : null}
  </>;
  return <ActionContext.Provider value={{reports,open:(slug,view)=>openEnd({slug,view})}}><main className={styles.shell}>
    <aside className={styles.sidebar}>
      <a className={styles.logo} href="/">Bons Plans <span>Mania</span></a><p className={styles.sideLabel}>Administration</p>
      <button type="button" className={styles.mobileMenu} aria-controls="rubriques" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>Menu <ChevronDown size={16}/></button>
      <nav id="rubriques" className={menuOpen ? undefined : styles.collapsed} aria-label="Rubriques des offres">
        {triage && <button className={section === "watch" ? styles.navActive : ""} onClick={() => showSection("watch")}><ArrowDown size={18}/> Surveillance des prix</button>}
        {triage && <button className={section === "triage" ? styles.navActive : ""} onClick={() => showSection("triage")}><CalendarClock size={18}/> Suivi hors Amazon</button>}
        <button className={section === "events" ? styles.navActive : ""} onClick={()=>showSection("events")}><Ticket size={18}/> Concours et tests <b>{eventItems.length}</b></button>
        <button className={section === "reports" ? styles.navActive : ""} onClick={()=>showSection("reports")}><Flag size={18}/> Mes signalements <b>{reportedItems.length}</b></button>
        <button className={section === "products" ? styles.navActive : ""} onClick={() => showSection("products")}><ShoppingBag size={18}/> Fiches produit actives <b>{products.length}</b></button>
        <button className={section === "merchant-checks" ? styles.navActive : ""} onClick={() => showSection("merchant-checks")}><RefreshCw size={18}/> Prix des produits <b>{merchantDeals.length}</b></button>
        <button className={section === "archive" ? styles.navActive : ""} onClick={() => showSection("archive")}><Archive size={18}/> À archiver <b>{archiveCount}</b></button>
        <button className={section === "review" ? styles.navActive : ""} onClick={() => showSection("review")}><AlertTriangle size={18}/> À vérifier <b>{reviewCount}</b></button>
        <button className={section === "archived" ? styles.navActive : ""} onClick={() => showSection("archived")}><Archive size={18}/> Fiches archivées <b>{archivedCount}</b></button>
        <a href="/administration/cadeaux"><ShoppingBag size={18}/> Collections cadeaux</a>
        <a href="/administration/prozis">Pilotage Prozis</a>
        <a href="/administration/codes-promo">Suivi des codes promo</a>
        <button className={section === "deals" ? styles.navActive : ""} onClick={() => showSection("deals")}><ShoppingBag size={18}/> Toutes les offres <b>{liveDeals.length}</b></button>
        <button className={section === "codes" ? styles.navActive : ""} onClick={() => showSection("codes")}><Tag size={18}/> Codes promo <b>{summary.totalCodes}</b></button>
        <button className={section === "homepage" ? styles.navActive : ""} onClick={() => showSection("homepage")}><ArrowUp size={18}/> Page d’accueil <b>15</b></button>
        <button className={section === "price-drops" ? styles.navActive : ""} onClick={() => showSection("price-drops")}><ArrowDown size={18}/> Prix en baisse <b>{Object.keys(priceDrops).length}</b></button>
        <button onClick={() => { showSection("deals"); setStatus("missing-link"); }}><Link2Off size={18}/> Liens manquants <b className={styles.dangerCount}>{liveStatuses.filter((dealStatus) => dealStatus === "missing-link").length}</b></button>
        <button onClick={() => { showSection("deals"); setStatus("missing-image"); }}><ImageOff size={18}/> Images manquantes <b>{liveStatuses.filter((dealStatus) => dealStatus === "missing-image").length}</b></button>
        <a href="/archives/bons-plans"><Archive size={18}/> Archives <b>{summary.totalArchived}</b></a>
      </nav>
      <div className={styles.apiCard}><span className={styles.liveDot}/> API Amazon active<strong>Vérification à l’ouverture d’une fiche</strong></div>
    </aside>
    <section className={styles.workspace}>
      <header className={styles.header}>
        <div><p>Cockpit éditorial</p><h1>{section === "watch" ? "Surveillance des prix" : section === "triage" ? "Offres hors Amazon" : section === "merchant-checks" ? "Contrôle hors Amazon" : "Bonjour Nathalie 👋"}</h1></div>
        <button className={styles.checkButton} onClick={() => showSection(section === "triage" ? "products" : triage ? "triage" : section === "merchant-checks" ? "products" : "merchant-checks")}>
          <RefreshCw size={17}/> {section === "triage" || (!triage && section === "merchant-checks") ? "Fiches produit" : "Vérifier hors Amazon"}
        </button>
      </header>
      {(authenticated || preview) && priceAlerts.length > 0 && <details>
        <summary>Prix à recontrôler ({priceAlerts.length})</summary>
        <ul>{priceAlerts.map(alert=><li key={alert.slug}>
          <a href={"/article/"+alert.slug}>{alert.title}</a> — {alert.reason}
        </li>)}</ul>
      </details>}
      {authenticated&&<details style={{background:"white",padding:16,borderRadius:14,marginBottom:14}} onToggle={e=>setBeautyOpen(e.currentTarget.open)}>
        <summary style={{cursor:"pointer",color:"#842740",fontWeight:700}}>★ Beauté · Les coups de cœur de Nathalie</summary>
        {beautyOpen&&<BeautyPicks/>}
      </details>}
      {authenticated&&<VisitorSearch/>}
      <section className={styles.connectionPanel} aria-label="Connexion administrateur et Affilae">
        <p>{authenticated ? "Session administrateur active" : "Contrôle manuel disponible. Connecte-toi pour lire les prix en ligne, tester Affilae ou publier un lot."}</p>
        <div className={styles.connectionButtons}>
          {!authenticated ? <button type="button" className={styles.checkButton} onClick={() => { setActionError(""); setShowLogin(true); }}>Se connecter</button> : null}
          <button type="button" className={styles.checkButton} disabled={affilaePending} onClick={testAffilae}>{affilaePending ? "Test en cours…" : "Tester Affilae"}</button>
        </div>
        {!endRequest&&loginForm}
        {affilaeMessage ? <p role="status">{affilaeMessage}</p> : null}
      </section>

      {monitorError && <p role="status">Une partie des tests de liens est indisponible. Les fiches concernées restent à contrôler.</p>}
      {reportError&&<p role="alert">{reportError}</p>}
      {section==="events"||section==="reports"?<AttentionList key={section} events={section==="events"} items={section==="events"?eventItems:reportedItems}/>
      : section === "watch" ? authenticated ? <PriceWatch offers={tracked} amazon={()=>showSection("price-drops")} expired={()=>setAuthenticated(false)}/> : <p>Connecte-toi pour consulter ta surveillance des prix.</p>
      : section === "triage" ? <OfferTriage offers={tracked} renderReminder={quickReminder} asOf={Date.parse(now)} authenticated={authenticated} setSession={setAuthenticated}
        onLogin={() => {setAuthenticated(false);setShowLogin(true);setActionError("");window.scrollTo(0,0);}}
        pending={pendingChanges.map(c=>c.slug)} onReview={reviewPending} onPrepare={(slug,price) => {
          const deal = effectiveDeals.find(d=>d.slug===slug && d.productRecord && !d.expired && outsideAmazon(d));
          if(!deal) return "À traiter dans le bilan avec Codex.";
          return preparePrice(deal,price);
        }} eligible={merchantDeals.map(d=>d.slug)} />
      : section === "merchant-checks" ? <MerchantChecks deals={merchantDeals} authenticated={authenticated}
        onLogin={() => { setAuthenticated(false); setShowLogin(true); setActionError(""); }}
        onEdit={deal => { showSection("products"); setQuery(deal.slug); setCategory("all"); setSort("default"); setSelected(deal.slug); }}
        links={linkResults} reminders={reminders} pending={pendingChanges} onPrepare={preparePrice} onReview={reviewPending}/>
      : <>
      <section className={styles.stats}>
        <article><span className={styles.statIconGreen}><Check size={20}/></span><div><strong>{liveStatuses.filter((dealStatus) => dealStatus === "ok").length}</strong><small>fiches sans anomalie</small></div></article>
        <article><span className={styles.statIconPink}>€</span><div><strong>{liveStatuses.filter((dealStatus) => dealStatus === "missing-price" || dealStatus === "price-check").length}</strong><small>prix à contrôler</small></div></article>
        <article><span className={styles.statIconOrange}><AlertTriangle size={20}/></span><div><strong>{issueCount}</strong><small>points à vérifier</small></div></article>
        <article><span className={styles.statIconBlue}><ShoppingBag size={20}/></span><div><strong>{liveDeals.length}</strong><small>offres actives au total</small></div></article>
      </section>
      <section className={styles.alertBox}><div><span>CONTRÔLE RÉEL</span><h2>{issueCount ? `${issueCount} fiches demandent ton attention` : "Aucune anomalie dans les fiches affichées"}</h2><p>Le cockpit analyse liens, images, prix renseignés et dates de fin. Amazon est interrogé en direct fiche par fiche.</p></div><button onClick={() => setStatus(issueCount ? "issues" : "all")}>Voir les contrôles <ArrowUp size={16}/></button></section>
      <section className={styles.merchantPanel} aria-label="Offres par marque affiliée">
        <label htmlFor="affiliate-merchant">Marque affiliée</label>
        <select id="affiliate-merchant" value={merchant} onChange={(event) => { setMerchant(event.target.value); setSection("products"); setCategory("all"); setStatus("all"); setQuery(""); setSelected(null); }}>
          <option value="all">Toutes mes marques affiliées</option>
          {merchants.map((item) => <option key={item.key} value={item.key}>{item.label} ({item.count})</option>)}
        </select>
        <p>Fiches produit publiées et actives, sur toute la liste. Pour contrôler les anciennes fiches en premier, choisis « Publications les plus anciennes » dans « Trier par ». Les fiches dont la marque affiliée manque ou dont le classement est ambigu sont signalées ci-dessous.</p>
      </section>
      {metadataIssues.length > 0 ? <details className={styles.metadataIssues}><summary>{metadataIssues.length} fiches à renseigner ou à vérifier</summary><p>Ces fiches ne sont pas attribuées automatiquement à la vue produit. Vérifiez le type et le marchand enregistrés.</p><ul>{metadataIssues.map((deal) => <li key={deal.slug}><a href={`/article/${deal.slug}`} target="_blank" rel="noopener">{deal.title}</a> — {deal.metadataIssue}</li>)}</ul></details> : null}
      <div className={styles.toolbar}>
        <label><Search size={18}/><input value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Rechercher une offre" placeholder="Produit, marque, ASIN ou lien d’article…"/></label>

        <div className={styles.selectWrap}><select aria-label="Statut du contrôle" value={status} onChange={(event) => setStatus(event.target.value as "all" | "issues" | DealStatus)}><option value="all">Tous les statuts</option><option value="issues">Toutes les anomalies</option><option value="due">À contrôler aujourd’hui</option><option value="scheduled">Contrôles programmés</option><option value="missing-link">Lien inaccessible</option><option value="missing-image">Image manquante</option><option value="missing-price">Prix manquant</option><option value="price-check">Prix Amazon à contrôler</option><option value="unavailable">Produit indisponible</option><option value="unchecked">Non contrôlé</option><option value="expiring">Expire bientôt</option><option value="ok">À jour</option></select><ChevronDown size={15}/></div>
      </div>
      <div className={styles.listTools}>
        <label>Type de contenu <select value={category} onChange={(event) => setCategory(event.target.value)}><option value="all">Tous les types</option>{Object.entries(categoryLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        <label>Trier par <select value={sort} onChange={(event) => { setSort(event.target.value); setSelected(null); }}><option value="default">{section === "products" ? "Publications les plus récentes" : "Ordre du site"}</option><option value="published-oldest">Publications les plus anciennes</option><option value="oldest">Mises à jour les plus anciennes</option><option value="recent">Mises à jour les plus récentes</option><option value="title">Nom du produit</option></select></label>
        <button onClick={() => { setQuery(""); setMerchant("all"); setCategory("all"); setStatus("all"); setSort("default"); }}>Réinitialiser les filtres</button>
      </div>
      <nav className={styles.pagination} aria-label="Pages des offres">
        <span>{filtered.length ? `${(currentPage - 1) * PAGE_SIZE + 1}–${Math.min(currentPage * PAGE_SIZE, filtered.length)} sur ${filtered.length} offres` : "Aucune offre"}</span>
        <button disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>Précédent</button>
        <span aria-live="polite">Page {currentPage} / {totalPages}</span>
        <button disabled={currentPage === totalPages} onClick={() => setPage(currentPage + 1)}>Suivant</button>
      </nav>
      <section className={styles.reviewIntro}>
        <h2>{section === "products" ? "Fiches produit actives" : section === "archive" ? "À archiver" : section === "review" ? "À vérifier" : section === "archived" ? "Fiches archivées" : "Toutes les offres"}</h2>
        <p>{section === "products" ? "Cette vue exclut les brouillons, archives, guides, sélections, tests, concours et codes promo. " : ""}Seules les fins d’offre documentées et dépassées, heure de Paris, sont proposées à l’archivage. Aucun archivage automatique. Les dates non confirmées et les liens inaccessibles restent à vérifier.</p>
        {section === "archive" ? <div className={styles.batchTools}><label><input type="checkbox" aria-label="Cocher les offres de cette page" checked={visibleDeals.length > 0 && visibleDeals.every((deal) => checked.includes(deal.slug))} onChange={(event) => setChecked((current) => event.target.checked ? [...new Set([...current, ...visibleDeals.map((deal) => deal.slug)])] : current.filter((slug) => !visibleDeals.some((deal) => deal.slug === slug)))}/> Cocher cette page</label><button disabled={!checked.length || Boolean(actionPending)} onClick={queueChecked}>Examiner l’archivage de {checked.length} offre(s)</button></div> : null}
      </section>
      <p className={styles.scopeNote}>{filtered.length} offre{filtered.length > 1 ? "s" : ""} affichée{filtered.length > 1 ? "s" : ""} sur {section === "archived" ? `${archivedCount} fiches archivées` : `${liveDeals.length} fiches actives`}.</p>
      <div className={styles.contentGrid}>
        <section className={styles.dealList}><div className={styles.listHead}><span>OFFRE</span><span>PRIX</span><span>ÉTAT</span></div>
          {visibleDeals.map((deal) => <div key={deal.slug} className={`${styles.dealRow} ${active?.slug === deal.slug ? styles.selected : ""}`}>
            <div className={styles.rowChoice}>{reviewFor(deal).group === "archive" ? <input type="checkbox" aria-label={`Cocher ${deal.title}`} checked={checked.includes(deal.slug)} onChange={(event) => setChecked((current) => event.target.checked ? [...current, deal.slug] : current.filter((slug) => slug !== deal.slug))}/> : null}<button aria-label={`Sélectionner ${deal.title}`} onClick={() => setSelected(deal.slug)} className={styles.thumb}>{deal.image && !deal.image.includes("placeholder") ? <Image src={deal.image} alt="" width={44} height={44}/> : <ShoppingBag size={21}/>}</button></div>
            <div className={styles.dealName}><a href={`/article/${deal.slug}`} target="_blank" rel="noopener">{deal.title} <ExternalLink size={12}/></a><span>{deal.merchant}</span><p className={styles.reviewReason}><b>{formatOfferEnd(deal.endDate)}</b><br/>{reviewFor(deal).reason}</p>{deal.hasLink && outsideAmazon(deal) && deal.productRecord && <a href={"/go/" + (deal.affiliateAlias || deal.slug)} target="_blank" rel="nofollow sponsored noopener">Ouvrir chez {deal.merchant} <ExternalLink size={12}/></a>}{deal.offerEndSource && <a href={deal.offerEndSource} target="_blank" rel="noopener">Vérifier la source <ExternalLink size={12}/></a>}</div><span className={styles.price}>{priceDrops[deal.slug]?.displayPrice || deal.price}</span><span className={`${styles.status} ${styles.warning}`}>{reviewFor(deal).group === "archive" ? "Fin confirmée" : deal.expired ? "Archivée" : reviewFor(deal).group === "review" ? "À vérifier" : statusLabel[statusFor(deal)]}</span>
          </div>)}{filtered.length === 0 ? <p className={styles.empty}>Aucune offre ne correspond à ces filtres. Essaie un autre mot ou réinitialise les filtres.</p> : null}
        </section>
        <aside className={styles.editor}>{active ? <><span className={styles.editorEyebrow}>FICHE SÉLECTIONNÉE</span>
          {liveImage && !liveImage.includes("placeholder") ? <div className={styles.previewImage}><Image src={liveImage} alt="" width={250} height={150}/></div> : null}
          <h2>{amazonOffer?.title || active.title}</h2><a href={`/article/${active.slug}`} target="_blank">Voir l’article <ExternalLink size={14}/></a>
          <div className={styles.field}><label>Marchand</label><input value={active.merchant} readOnly/></div><div className={styles.field}><label>{active.amazonAsin ? "Prix Amazon actuel ou prix à enregistrer" : "Prix à enregistrer"}</label><input value={amazonLoading ? "Vérification en cours…" : editablePrice} disabled={amazonLoading} onChange={(event) => setManualPrices((prices) => ({ ...prices, [active.slug]: event.target.value }))} placeholder="Exemple : 29,99 €"/></div>
          {active.endDate ? <div className={styles.field}><label>Date de fin</label><input value={formatOfferEnd(active.endDate)} readOnly/></div> : null}
          <div className={`${styles.audit} ${amazonOffer?.error ? styles.auditWarning : ""}`}>{amazonLoading ? <LoaderCircle className={styles.spin} size={17}/> : amazonOffer?.error ? <AlertTriangle size={17}/> : <Check size={17}/>}<div><b>{amazonLoading ? "Interrogation de l’API Amazon" : amazonOffer?.error || (active.amazonAsin ? amazonOffer?.availability || "Offre Amazon vérifiée" : "Données éditoriales analysées")}</b><small>{amazonOffer?.checkedAt ? `Vérifié le ${new Date(amazonOffer.checkedAt).toLocaleString("fr-FR")}` : "Aucune estimation inventée"}</small></div></div>
          {!active.amazonAsin && linkResult?.checkedAt ? <div className={`${styles.audit} ${linkResult.ok ? "" : styles.auditWarning}`}>{linkResult.ok ? <Check size={17}/> : <AlertTriangle size={17}/>}<div><b>{linkResult.ok ? `Lien marchand accessible (${linkResult.status})` : `Lien à vérifier (${linkResult.status || "réseau"})`}</b><small>Contrôlé automatiquement le {new Date(linkResult.checkedAt).toLocaleString("fr-FR")}</small></div></div> : null}
          {amazonOffer?.oldPrice ? <p className={styles.amazonSaving}>Prix précédent affiché : <b>{amazonOffer.oldPrice}</b>{amazonOffer.savingsPercent ? ` · -${amazonOffer.savingsPercent}%` : ""}</p> : null}
          {activePriceDrop ? <div className={styles.priceDropCard}><ArrowDown size={18}/><div><b>Vraie baisse constatée : {activePriceDrop.changePercent}%</b><small>{activePriceDrop.previousPrice?.toLocaleString("fr-FR", { style: "currency", currency: "EUR" })} → {activePriceDrop.displayPrice} · relevé le {new Date(activePriceDrop.checkedAt).toLocaleString("fr-FR")}</small></div></div> : null}
          {active.expired&&active.archiveReason&&<p>Motif d’archivage · {active.archiveReason}</p>}
          <OfferButtons slug={active.slug} archived={active.expired} disabled={!!actionPending}/>
          <div className={styles.actionDock}>
            <div className={styles.actionInfo}><b>Actions {authenticated ? <span className={styles.connected}>Connectée</span> : null}</b><p>Ajoute la correction au lot.</p></div>

            {actionError ? <p className={styles.actionError}><AlertTriangle size={15}/> {actionError}</p> : null}
            <div className={styles.actionButtons}>{!isParticipation(active.category)&&<><button className={styles.updateOnly} disabled={Boolean(actionPending) || active.expired} onClick={() => queueAction("update")}><Check size={16}/> Mettre à jour</button><button className={styles.updateAndRaise} disabled={Boolean(actionPending) || active.expired} onClick={() => queueAction("raise")}><ArrowUp size={16}/> Mettre à jour et remonter</button></>}<button className={styles.archiveButton} onClick={() => queueAction(active.expired ? "restore" : "archive")} disabled={Boolean(actionPending) || (active.expired && isParticipation(active.category) && offerHasEnded(active.endDate)) || (!active.expired && reviewFor(active).group !== "archive")}><Archive size={16}/> {active.expired ? "Restaurer" : "Ajouter au lot d’archivage"}</button></div>
          </div>
          <div className={styles.reminderBox}>
            <b><CalendarClock size={16}/> Programmer le prochain contrôle</b>
            <div className={styles.reminderPresets}>
              <button type="button" onClick={() => scheduleIn(active.slug, 1)}>Demain</button>
              <button type="button" onClick={() => scheduleIn(active.slug, 3)}>Dans 3 jours</button>
              <button type="button" onClick={() => scheduleIn(active.slug, 7)}>Dans 7 jours</button>
              {threeWeekButton(active.slug)}
            </div>
            <label>Date précise<input type="date" min={new Date().toLocaleDateString("sv-SE")} value={reminders[active.slug] || ""} onChange={(event) => saveReminder(active.slug, event.target.value || undefined)}/></label>
            {reminderStatus(active.slug)}
          </div>
          {pendingChanges.length ? <div className={styles.pendingBox}><b>{pendingChanges.length} modification{pendingChanges.length > 1 ? "s" : ""} en attente</b><div>{pendingChanges.map((change) => <p key={change.slug}><span><b>{actionLabels[change.action]}</b> · {change.title}</span><button onClick={() => removePending(change.slug)} aria-label={`Retirer ${change.title}`}>×</button></p>)}</div><button disabled={Boolean(actionPending)} onClick={reviewPending}>{actionPending === "publish" ? <LoaderCircle className={styles.spin} size={16}/> : <Check size={16}/>} Vérifier le lot avant confirmation</button></div> : null}
          <button className={styles.copyFallback} onClick={() => copyAction("update")}>Copier la demande pour Codex</button>
        </> : null}</aside>
      </div>
      </>}
    </section>
    {confirmation ? <div className={styles.modalBackdrop}><section ref={dialogRef} className={styles.confirmDialog} role="dialog" aria-modal="true" aria-labelledby="confirm-title"><h2 id="confirm-title">Confirmer ce lot exact</h2><p>{confirmation.length} modification(s). Les articles archivés restent consultables à leur adresse avec le bandeau « Offre terminée » et peuvent être restaurés.</p><ul>{confirmation.map((change) => { const deal = effectiveDeals.find((item) => item.slug === change.slug); return <li key={change.slug}><strong>{actionLabels[change.action]} : {change.title}</strong><br/><a href={`/article/${change.slug}`} target="_blank" rel="noopener">/article/{change.slug}</a>{change.action === "archive" && deal ? <p>{formatOfferEnd(deal.endDate)} — {deal.offerEndReason}<br/><a href={deal.offerEndSource} target="_blank" rel="noopener">Vérifier la source</a></p> : ["update", "raise"].includes(change.action) && change.price ? <p>Prix demandé : {change.price}</p> : null}</li>; })}</ul>{actionError ? <p role="alert">{actionError}</p> : null}<div className={styles.confirmActions}><button autoFocus disabled={Boolean(actionPending)} onClick={() => setConfirmation(null)}>Annuler</button><button disabled={Boolean(actionPending)} onClick={publishPending}>{actionPending ? "Validation en cours…" : "Confirmer et publier ce lot"}</button></div></section></div> : null}
    {endRequest && endItem && <OfferDialog key={endItem.slug} deal={endItem} start={endRequest.view}
      pending={pendingChanges.some(change=>change.slug===endItem.slug)} saved={reports[endItem.slug]} store={saveReport}
      broken={!!(linkResults[endItem.slug]?.error || linkResults[endItem.slug]?.ok===false || (linkResults[endItem.slug]?.status??0)>=400)}
      authenticated={authenticated} close={()=>{openEnd(undefined);setShowLogin(false);setPassword("");}}
      loginForm={showLogin?loginForm:null} login={()=>{setShowLogin(true);setAuthenticated(false);setActionError("");}}
      inOtherLot={()=>JSON.parse(localStorage.getItem(PENDING_CHANGES_KEY)||"[]").some((c:PendingChange)=>c.slug===endItem.slug)}
      done={(message,reason)=>{
        if(reason){
          recordArchives([{slug:endItem.slug,action:"archive",reason:endReasons[reason]}]);
          setChecked(current=>current.filter(slug=>slug!==endItem.slug));
        }
        openEnd(undefined);setShowLogin(false);setPassword("");setToast(message);window.setTimeout(()=>setToast(""),6000);
      }}/>}
    {toast ? <div className={styles.toast} role="status">{toast}</div> : null}
  </main></ActionContext.Provider>;
}

const BeautyPicks = dynamic(() => import("./BeautyPicks"));

const PriceWatch = dynamic(() => import("./PriceWatch"));
