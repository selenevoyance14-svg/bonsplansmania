import { snapshot } from "./deal-model";
import type { LiveAmazonOffer } from "./amazon-offer-client";
export const states = [
  "Disponible",
  "Précommande",
  "À venir",
  "À vérifier",
  "Épuisé",
  "Offre terminée",
] as const;
export const worlds = [
  "Beauté et soins",
  "Maquillage",
  "Parfums",
  "Jouets et constructions",
  "Chocolat",
  "Gourmandises",
  "Thé et café",
  "Bijoux",
  "Bougies et senteurs",
  "Animaux",
];
export type Sale = {
  variantVerified?: boolean;
  id: string;
  seller: string;
  alias?: string;
  asin?: string;
  source?: string;
  price?: number;
  shipping?: number;
  terms?: string;
  checked?: string;
  until?: string;
  saleEnd?: string;
  codeEnd?: string;
  freeEnd?: string;
  planEnd?: string;
  state: (typeof states)[number];
  plan?: {
    next: number;
    months: number;
    renewal: string;
    cancel: string;
    fees: number;
  };
};
export type Model = {
  year: number;
  brand: string;
  ref: string;
  variant: string;
  name: string;
  who: string;
  age?: number;
  maxAge?: number;
  world: string;
  label: string;
  cases?: number;
  hint?: string;
  photo?: string;
  open?: string;
};
export type Entry = Model &
  Sale & { slug: string; key: string; uid: string; verified?: boolean };
export const paris = (time: number) =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Paris" }).format(time);
export const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
export const keyFor = (x: Model) =>
  [x.year, norm(x.brand), x.ref, x.variant, x.age, x.maxAge]
    .map((v) => encodeURIComponent(v ?? ""))
    .join(":");
export const euros = (n?: number) =>
  n == null
    ? "Prix à vérifier"
    : (n / 100).toLocaleString("fr-FR", { style: "currency", currency: "EUR" });
export const cost = (n?: number) => Number.isSafeInteger(n) && n! >= 0;
export function evaluate(
  x: Entry,
  now: number,
  demo: boolean,
  live?: LiveAmazonOffer | null,
) {
  const today = paris(now),
    p = x.plan;
  const old = (d?: string) => !!d && d < today;
  const ended = old(x.saleEnd) || x.state === "Offre terminée";
  const stale =
    !demo &&
    (!x.until ||
      old(x.until) ||
      !x.checked ||
      x.checked > today ||
      old(x.planEnd) ||
      old(x.codeEnd) ||
      old(p?.cancel));
  const am = x.asin && !demo ? snapshot(x.asin, live, now) : undefined;
  let state: Sale["state"] = ended
    ? "Offre terminée"
    : stale
      ? "À vérifier"
      : x.state;
  let price = stale || ended ? undefined : x.price;
  if (
    x.asin &&
    !demo &&
    !ended &&
    !stale &&
    x.state !== "Épuisé" &&
    x.state !== "À venir"
  ) {
    state = am?.available
      ? "Disponible"
      : am?.available === false
        ? "Épuisé"
        : "À vérifier";
    price = am?.available ? am.price : undefined;
  }
  const shipping =
    stale || ended || (!demo && old(x.freeEnd)) ? undefined : x.shipping;
  const complete =
    !p ||
    (cost(p.next) &&
      cost(p.fees) &&
      Number.isInteger(p.months) &&
      p.months >= 1 &&
      !!p.renewal &&
      !!p.cancel);
  const min =
    price && cost(price) && complete
      ? price + (p ? p.next * (p.months - 1) : 0)
      : undefined;
  const total =
    min && cost(shipping) ? min + shipping! + (p?.fees ?? 0) : undefined;
  const active = state === "Disponible" || state === "Précommande";
  return {
    ...x,
    state,
    price,
    shipping,
    min,
    total,
    plan: stale || ended ? undefined : p,
    terms: stale || ended || (!demo && old(x.freeEnd)) ? "" : x.terms,
    checked: am?.checked ? paris(Date.parse(am.checked)) : x.checked,
    kind: p ? "Abonnement" : "Achat unique",
    buy: !demo && active && !!min && x.verified && !!x.alias,
    eligible: demo
      ? !ended && state !== "Épuisé" && !!min
      : active && !!min && x.verified,
  };
}
export type Row = ReturnType<typeof evaluate>;
export const defaults = {
  search: "",
  brand: "",
  who: "",
  age: "",
  budget: "",
  world: "",
  seller: "",
  kind: "Achat unique",
  state: "",
  sort: "Sélection",
};
export type Filters = typeof defaults;
export function select(rows: Row[], f: Filters) {
  const groups = new Map<string, Row[]>();
  for (const x of rows) {
    if (
      (["brand", "who", "world", "seller", "kind", "state"] as const).some(
        (k) => f[k] && x[k] !== f[k],
      ) ||
      (f.age &&
        (!x.age || x.age > +f.age || (x.maxAge ?? Infinity) < +f.age)) ||
      (f.budget && (x.min == null || x.min > +f.budget * 100)) ||
      !norm([x.brand, x.name, x.ref, x.seller, x.variant].join(" ")).includes(
        norm(f.search),
      )
    )
      continue;
    if (!groups.has(x.key)) groups.set(x.key, []);
    groups.get(x.key)!.push(x);
  }
  const price = (g: Row[]) => Math.min(...g.map((x) => x.min ?? Infinity));
  const date = (g: Row[]) =>
    g
      .map((x) => x.checked || "")
      .sort()
      .at(-1)!;
  return [...groups.values()].sort((a, b) => {
    const rank = (g: Row[]) =>
      g.some((x) => x.eligible)
        ? 0
        : g.every((x) => ["Épuisé", "Offre terminée"].includes(x.state))
          ? 2
          : 1;
    if (f.sort.startsWith("Prix")) {
      const l = price(a),
        r = price(b);
      return !isFinite(l) || !isFinite(r)
        ? l - r
        : (l - r) * (f.sort === "Prix croissant" ? 1 : -1);
    }
    return f.sort === "Marque A à Z"
      ? a[0].brand.localeCompare(b[0].brand, "fr")
      : f.sort === "Contrôle récent"
        ? date(b).localeCompare(date(a))
        : rank(a) - rank(b);
  });
}
