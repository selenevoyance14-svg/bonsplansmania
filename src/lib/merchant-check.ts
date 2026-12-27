import { offerHasEnded, type LinkHealth } from "./deal-archive";

export type Stock = "in" | "out" | "unknown";
export type MerchantReading = {
  checkedAt: string;
  priceCents?: number;
  stock: Stock;
  message: string;
  product?: string;
  host?: string;
  identity?: string;
  inaccessible?: boolean;
  deferred?: boolean;
};
export type CheckableDeal = {
  slug: string; updated: string; merchant: string; price: string;
  amazonAsin?: string; endDate?: string; destinationId?: string;
};
export type CheckRecord = MerchantReading & {
  method: "manual" | "page"; version: string; note?: string;
};
export const CHECKS_KEY = "bonsplansmania:merchant-checks:v1";

export function outsideAmazon(deal: Pick<CheckableDeal, "amazonAsin" | "merchant" | "slug">) {
  return !deal.amazonAsin && !/amazon|amzn/i.test(deal.merchant);
}

export function priceCents(input: unknown): number | undefined {
  if (typeof input === "number") {
    const cents = Math.round(input * 100);
    return cents > 0 && cents <= 99999999 && Math.abs(input * 100 - cents) < 0.000001 ? cents : undefined;
  }
  if (typeof input !== "string") return;
  const amount = input.trim().replace(/\s*€$/u, "");
  if (!/^(?:\d{1,6}|\d{1,3}(?:[ \u00a0\u202f]\d{3}))(?:[,.]\d{1,2})?$/.test(amount)) return;
  return priceCents(Number(amount.replace(/\s/g, "").replace(",", ".")));
}

export function euros(cents: number) {
  return (cents / 100).toFixed(2).replace(".", ",") + " €";
}

export function difference(deal: CheckableDeal, reading?: MerchantReading) {
  const base = priceCents(deal.price);
  if (!base || !reading?.priceCents) return;
  return reading.priceCents - base;
}

export function versionOf(deal: CheckableDeal) {
  return JSON.stringify([deal.merchant, deal.price, deal.updated, deal.endDate, deal.destinationId]);
}

export function recent(deal: CheckableDeal, check: CheckRecord | undefined, now: number): check is CheckRecord {
  if (!check || check.version !== versionOf(deal)) return false;
  const age = now - Date.parse(check.checkedAt);
  return age >= 0 && age < 86400000;
}

export type ReviewState = "todo" | "manual" | "read" | "changed" | "out" | "confirmed";
export function stateOf(deal: CheckableDeal, check: CheckRecord | undefined, now: number): ReviewState {
  if (!recent(deal, check, now)) return "todo";
  if (check.stock === "out") return "out";
  const delta = difference(deal, check);
  if (delta) return "changed";
  if (check.stock !== "in" || delta === undefined) return "manual";
  if (check.method !== "manual") return "read";
  return offerHasEnded(deal.endDate, new Date(now)) ? "manual" : "confirmed";
}

export function needsAttention(deal: CheckableDeal, link: LinkHealth | undefined, reminder: string | undefined, day: string, now: number) {
  return Boolean((reminder && reminder <= day) || offerHasEnded(deal.endDate, new Date(now))
    || (link?.checkedAt && link.ok === false));
}
