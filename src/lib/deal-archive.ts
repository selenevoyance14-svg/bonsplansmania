/** Shared by the cockpit and the archive endpoint. A date alone is not proof. */
export const MANUAL_DEAL_CATEGORIES = new Set(["bon-plan", "bon-plan-beaute", "box-beaute", "code-promo"]);
export type OfferEndEvidence = {
  endDate?: string;
  offerEndConfirmed?: boolean;
  offerEndSource?: string;
  offerEndReason?: string;
  expired?: boolean;
};
export type ReviewGroup = "archive" | "review" | "active" | "archived";
export type LinkHealth = { ok?: boolean; checkedAt?: string | null; error?: string; status?: number };
const parisFormatter = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" });
let lastSecond = NaN;
let lastDay = "";
export function parisDay(now: Date = new Date()): string {
  const second = Math.floor(now.getTime() / 1000);
  if (second !== lastSecond) {
    lastDay = parisFormatter.format(now);
    lastSecond = second;
  }
  return lastDay;
}
export function validOfferEnd(value?: string): boolean {
  if (!value) return false;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const parsed = new Date(`${value}T12:00:00Z`);
    return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
  }
  // An hour without its timezone is ambiguous. Do not silently use the browser timezone.
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/.test(value) && Number.isFinite(Date.parse(value));
}
export function offerHasEnded(value: string | undefined, now: Date = new Date()): boolean {
  if (!validOfferEnd(value)) return false;
  return value!.length === 10 ? value! < parisDay(now) : Date.parse(value!) < now.getTime();
}
export function hasConfirmedOfferEnd(deal: OfferEndEvidence): boolean {
  return deal.offerEndConfirmed === true && validOfferEnd(deal.endDate)
    && Boolean(deal.offerEndReason?.trim()) && /^https?:\/\//i.test(deal.offerEndSource || "");
}
export function reviewDeal(deal: OfferEndEvidence, link?: LinkHealth, now: Date = new Date()): { group: ReviewGroup; reason: string } {
  if (deal.expired) return { group: "archived", reason: "Archivage validé manuellement" };
  if (link && (link.ok === false || link.error || (link.status !== undefined && link.status >= 400))) {
    return { group: "review", reason: "Lien inaccessible : la fin de l’offre n’est pas déduite d’un échec réseau" };
  }
  if (!hasConfirmedOfferEnd(deal)) return { group: "review", reason: "Date de fin non confirmée ou source manquante / contradictoire" };
  if (!offerHasEnded(deal.endDate, now)) return { group: "active", reason: "La période annoncée n’est pas terminée (heure de Paris)" };
  return { group: "archive", reason: deal.offerEndReason! };
}
export function formatOfferEnd(value?: string): string {
  if (!validOfferEnd(value)) return "Date non confirmée";
  const date = new Date(value!.length === 10 ? `${value}T12:00:00Z` : value!);
  return date.toLocaleString("fr-FR", { timeZone: "Europe/Paris", day: "numeric", month: "long", year: "numeric", ...(value!.length === 10 ? {} : { hour: "2-digit", minute: "2-digit" }) }) + (value!.length === 10 ? " inclus · Paris" : " · Paris");
}

// Filtre d’affichage uniquement, sans changement du statut dans le cockpit.
export function priorityEligible(meta:{slug:string;expired?:boolean;archiveOnly?:boolean;endDate?:string},now=new Date()){
  if(meta.expired || meta.archiveOnly || offerHasEnded(meta.endDate,now)) return false;
  const day=parisDay(now);
  const year=day.slice(0,4);
  const campaign=meta.slug.match(/(?:^|-)(20\d\d)(?:-|$)/)?.[1];
  if(/black-(?:friday|week)|cyber-monday/.test(meta.slug)){
    const thanksgiving=new Date(Date.UTC(+year,10,22));
    thanksgiving.setUTCDate(22+(4-thanksgiving.getUTCDay()+7)%7+4);
    return (!campaign || campaign===year) && day>=year+"-11-01" && day<=thanksgiving.toISOString().slice(0,10);
  }
  if(/(?:^|-)(noel|secret-santa|calendrier-avent)(?:-|$)/.test(meta.slug))
    return (!campaign || campaign===year) && day<=year+"-12-25";
  return true;
}

export function formatArchiveDate(value?: string): string {
  if (!value || !validOfferEnd(value)) return "Date de fin non précisée";
  const timed = value.length > 10;
  const date = new Date(timed ? value : value + "T12:00:00Z");
  const timeZone = "Europe/Paris";
  const day = date.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone });
  if (!timed) return day;
  const time = date.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone });
  return day + " à " + time.replace(":", " h ");
}
