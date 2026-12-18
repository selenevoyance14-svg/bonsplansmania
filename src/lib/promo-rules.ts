import type { CodePromoOffer } from "./code-promo-offers";
import { parisDate, isCodePromoOfferActive } from "./code-promo-status";

export type Rule = {
  shortTitle?: string;
  category?: string;
  minimum?: number;
  percent?: number;
  euros?: number;
  summary?: string;
  priority?: number;
  gift?: boolean;
  first?: boolean;
  free?: boolean;
  immediate?: boolean;
  logo?: string;
  published?: string;
  verification?: "merchant" | "tested" | "review";
  checked?: string;
};
export type Deal = Omit<CodePromoOffer, "affiliateUrl"> &
  Rule & { key: string; name: string; href: string; partner?: string };
export type Changes = Partial<
  Pick<
    Deal,
    | "code"
    | "title"
    | "conditions"
    | "expires"
    | "archived"
    | "value"
    | "priority"
    | "verification"
    | "checked"
    | "minimum"
    | "category"
  >
>;
export type Updates = Record<string, Changes>;
export const size = 12;
export const route = (n: number) =>
  n === 1 ? "/code-promo" : "/code-promo/page/" + n;
export const clean = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
export const euros = (n: number) =>
  new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(
    n / 100,
  );
export const day = (s: string) =>
  s.includes("T") ? parisDate(new Date(s)) : s;
export function distance(s: string | undefined, now: Date) {
  return s
    ? (Date.parse(day(s)) - Date.parse(parisDate(now))) / 86400000
    : Infinity;
}
export function status(d: Deal, now: Date) {
  if (d.archived) return "Archivée";
  if (!isCodePromoOfferActive(d, now))
    return d.starts &&
      !isCodePromoOfferActive({ ...d, expires: undefined }, now)
      ? "À venir"
      : "Offre expirée";
  if (d.verification === "tested" && d.checked) return "Code testé au panier";
  if (d.verification === "merchant") return "Offre communiquée par le marchand";
  return d.code ? "Code à reconfirmer" : "Offre à reconfirmer";
}
export function update(d: Deal, c?: Changes): Deal {
  if (!c) return d;
  const result = { ...d, ...c };
  // Une modification commerciale invalide les hypothèses du calcul initial.
  if (
    ["code", "title", "value", "conditions", "minimum"].some(
      (k) => k in c && c[k as keyof Changes] !== d[k as keyof Deal],
    )
  ) {
    return {
      ...result,
      shortTitle: undefined,
      summary: undefined,
      percent: undefined,
      euros: undefined,
      first: undefined,
      gift: undefined,
      free: undefined,
      immediate: undefined,
    };
  }
  return result;
}
export function estimate(d: Deal, cents: number) {
  if (
    !Number.isSafeInteger(cents) ||
    cents <= 0 ||
    d.minimum == null ||
    cents < d.minimum ||
    d.type === "cashback" ||
    d.gift
  )
    return;
  const saving = d.percent ? Math.round((cents * d.percent) / 100) : d.euros;
  if (!saving || saving > cents) return;
  return [saving, cents - saving];
}
export function kind(d: Deal) {
  if (d.type === "cashback") return "Cashback";
  if (d.gift || d.type === "cadeau") return "Cadeau";
  if (d.free || d.type === "livraison") return "Livraison";
  if (d.code) return "Code promo";
  if (d.immediate) return "Remise immédiate";
  return (
    (
      {
        newsletter: "Newsletter",
        parrainage: "Parrainage",
        fidelite: "Fidélité",
        soldes: "Soldes",
      } as Record<string, string>
    )[d.type] || "Offre"
  );
}
export function discount(d: Deal) {
  const m = d.value.match(/(\d+(?:[.,]\d+)?)\s*([%€])/);
  return m ? Number(m[1].replace(",", ".")) : 0;
}
