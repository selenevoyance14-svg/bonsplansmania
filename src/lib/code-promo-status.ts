import type { CodePromoOffer } from "./code-promo-offers";

export function parisDate(now: Date): string {
  return now.toLocaleDateString("en-CA", { timeZone: "Europe/Paris" });
}

/** Une date sans heure reste valable jusqu'à la fin du jour, à Paris. */
export function isCodePromoOfferActive(offer: CodePromoOffer, now: Date): boolean {
  if (offer.archived) return false;
  const day = parisDate(now);
  if (offer.starts && (offer.starts.includes("T")
    ? new Date(offer.starts).getTime() > now.getTime()
    : offer.starts > day)) return false;
  if (offer.expires && (offer.expires.includes("T")
    ? new Date(offer.expires).getTime() < now.getTime()
    : offer.expires < day)) return false;
  return true;
}
