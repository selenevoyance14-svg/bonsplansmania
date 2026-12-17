import type { LiveAmazonOffer } from "./amazon-offer-client";
export type Deal = { kind: "single"; priceInTitle?: boolean; alternate?: { asin: string; alias: string; label: string }; digital?: boolean; showObservedPrice?: boolean | "dispatch"; reference: string; tip: string; basis: string };
// Only used when Amazon supplied a higher comparison price in this same snapshot.
export function amazonReferenceLabel(basis?: string) {
  const label = basis?.trim();
  if (!label || /^(?:(?:Prix de )?référence Amazon(?: \(type non précisé\)|, nature non précisée| identique au prix affiché)|Prix de référence non communiqué)$/i.test(label)) {
    return "Prix de référence Amazon";
  }
  return label;
}

export const money = (n: number) =>
  (n / 100).toLocaleString("fr-FR", { style: "currency", currency: "EUR" });
export const saving = (price?: number, before?: number) =>
  price && before && before > price
    ? {
        difference: before - price,
        percent: (((before - price) * 100) / before).toLocaleString("fr-FR", {
          maximumFractionDigits: 1,
        }),
      }
    : null;
export const cents = (s?: string | null) =>
  s && /^\s*\d[\d\s]*(?:[.,]\d{1,2})?\s*€\s*$/.test(s)
    ? Math.round(Number(s.replace(/[\s€]/g, "").replace(",", ".")) * 100) ||
      undefined
    : undefined;
export function snapshot(
  asin: string,
  o?: LiveAmazonOffer | null,
  now = Date.now(),
  showObservedPrice: Deal["showObservedPrice"] = false,
) {
  const age = now - Date.parse(o?.checkedAt || "");
  if (
    !o ||
    o.asin !== asin ||
    o.currency !== "EUR" ||
    !Number.isFinite(age) ||
    age < 0 ||
    age > 21600000
  )
    return;
  if (o.inStock === false) return { available: false };
  const dispatch = showObservedPrice === "dispatch" && o.inStock == null &&
    /^Habituellement expédié sous \d+(?: à \d+)? (?:jours|semaines|mois)$/i.test(o.availability || "")
    ? o.availability : undefined;
  const price = cents(o.price);
  if (
    !price ||
    (o.inStock !== true && !dispatch && !(showObservedPrice === true && o.inStock == null && !o.availability)) ||
    (o.priceAmount != null && Math.round(o.priceAmount * 100) !== price)
  )
    return;
  return {
    available: o.inStock,
    dispatch,
    price,
    before: cents(o.oldPrice),
    checked: o.checkedAt,
  };
}
