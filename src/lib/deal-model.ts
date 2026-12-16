import type { LiveAmazonOffer } from "./amazon-offer-client";
export type Deal = { kind: "single"; digital?: boolean; reference: string; tip: string; basis: string };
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
  const price = cents(o.price);
  if (
    !price ||
    o.inStock !== true ||
    (o.priceAmount != null && Math.round(o.priceAmount * 100) !== price)
  )
    return;
  return {
    available: true,
    price,
    before: cents(o.oldPrice),
    checked: o.checkedAt,
  };
}
