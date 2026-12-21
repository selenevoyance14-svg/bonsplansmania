import type {
  CommunityMerchantOffer,
  CommunityProduct,
} from "./community-products";
import type { LiveAmazonOffer } from "./amazon-offer-client";

export type Quote = {
  cents: number;
  before: number;
  percent: number;
  date: string;
  basis: string;
};
export const money = (c: number) =>
  (c / 100).toLocaleString("fr-FR", { style: "currency", currency: "EUR" });
export const merchant = (o: CommunityMerchantOffer) =>
  o.amazonAsin
    ? "Amazon"
    : o.merchant.replace(/^lookfantastic$/i, "Lookfantastic");

function cents(value?: string | null) {
  const match = value?.replace(/\s/g, "").match(/^(\d+)(?:[,.](\d{1,2}))?€$/);
  return match
    ? Number(match[1]) * 100 + Number((match[2] || "").padEnd(2, "0"))
    : 0;
}
function quote(
  current: number,
  ref: number,
  date: string,
  basis: string,
): Quote | null {
  if (!current) return null;
  const percent = ref > current ? Math.round(((ref - current) * 100) / ref) : 0;
  return { cents: current, before: percent ? ref : 0, percent, date, basis };
}
export function amazonQuote(
  item: LiveAmazonOffer | null | undefined,
  asin: string,
  now: number,
) {
  if (
    !item ||
    item.asin !== asin ||
    item.inStock !== true ||
    item.currency !== "EUR" ||
    /rupture|indisponible|pas en stock/i.test(item.availability || "")
  )
    return null;
  const time = Date.parse(item.checkedAt || "");
  if (!(time <= now && now - time < 6 * 3600000)) return null;
  const amount = cents(item.price);
  if (item.priceAmount != null && amount !== Math.round(item.priceAmount * 100))
    return null;
  return quote(
    amount,
    cents(item.oldPrice),
    new Date(time).toLocaleString("fr-FR", {
      timeZone: "Europe/Paris",
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    }),
    "Prix de référence Amazon",
  );
}
export function publicQuote(o: CommunityMerchantOffer, today: string) {
  if (
    o.amazonAsin ||
    o.verificationStatus !== "verified" ||
    o.priceKind !== "public" ||
    !o.checkedAt ||
    !/^\d{4}-\d{2}-\d{2}$/.test(o.checkedAt) ||
    /indisponible|rupture|à confirmer|épuisé/i.test(o.offer || "")
  )
    return null;
  const age = Date.parse(today) - Date.parse(o.checkedAt);
  if (!(age >= 0 && age < 7 * 86400000)) return null;
  return quote(
    cents(o.price),
    Math.round((o.referencePrice || 0) * 100),
    o.checkedAt.split("-").reverse().join("/"),
    "Prix barré marchand",
  );
}
export function formatOf(
  p: CommunityProduct,
  offer?: CommunityMerchantOffer,
  liveTitle?: string,
) {
  const size = (s?: string) =>
    s
      ?.match(/\b\d+(?:[.,]\d+)?\s*(?:ml|cl|g|kg|l)\b/i)?.[0]
      .replace(/\s*(ml|cl|g|kg|l)$/i, " $1")
      .toLowerCase();
  if (p.category === "coffrets") return "Coffret";
  return (
    size(offer?.note) ||
    p.format ||
    size(p.name) ||
    size(liveTitle) ||
    size(p.imageAlt) ||
    size(p.lead) ||
    ""
  );
}
