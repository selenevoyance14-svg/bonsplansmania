export type Plan = {
  id: string;
  months: number;
  first: number;
  next: number | null;
  interval: number;
  shipmentInterval: number;
  shipping: number | null;
  laterShipping: number | null;
  delivery: string;
  renewal: string;
  kind: "single" | "flex" | "fixed";
  photo?: string;
  alt?: string;
  contents?: string;
  themes?: string[];
  source?: string;
  label?: string;
  reason?: string;
  direct?: boolean;
  alias?: string;
};
export type Edition = {
  slug: string;
  brand: string;
  name: string;
  photo: string;
  alt: string;
  contents: string;
  themes: string[];
  audience: string;
  source: string;
  checked: string;
  until: string;
  month?: string;
  starts?: string;
  status: "verified" | "pending" | "unavailable";
  plans: Plan[];
  pick?: string;
  favorite?: string;
};
export type Offer = Omit<Edition, "plans"> &
  Plan & { key: string; href: string | null };
export const paris = (time = new Date()) =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Paris" }).format(time);
export const monthLabel = (key: string) =>
  new Date(key + "-01T12:00Z").toLocaleDateString("fr-FR", {
    month: "long",
    year: "numeric",
    timeZone: "Europe/Paris",
  });
export const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
export function guideMonth(slug: string) {
  const match = /^box-beaute-([a-z]+)-(\d{4})-comparatif$/.exec(slug);
  if (!match) return "";
  const m =
    "janvier fevrier mars avril mai juin juillet aout septembre octobre novembre decembre"
      .split(" ")
      .indexOf(match[1]) + 1;
  return m ? match[2] + "-" + String(m).padStart(2, "0") : "";
}
export const payments = (p: Plan) => p.months / p.interval;
export const minimum = (p: Plan) => p.first + (payments(p) - 1) * (p.next ?? 0);
export function delivered(p: Plan) {
  const later = p.months / p.shipmentInterval - 1;
  return p.shipping === null || (later && p.laterShipping === null)
    ? null
    : minimum(p) + p.shipping + later * (p.laterShipping ?? 0);
}
export function active(o: Offer, date: string) {
  return (
    o.status === "verified" &&
    o.checked <= date &&
    (!o.starts || o.starts <= date) &&
    date <= o.until &&
    (!o.month || o.month === date.slice(0, 7)) &&
    !!o.source &&
    Number.isSafeInteger(o.first) &&
    o.first > 0 &&
    Number.isInteger(payments(o)) &&
    payments(o) >= 1 &&
    (o.kind === "single"
      ? o.next === null && payments(o) === 1
      : o.next !== null && Number.isSafeInteger(o.next) && o.next > 0)
  );
}
export const defaults = {
  search: "",
  brand: "",
  kind: "",
  budget: "",
  theme: "",
  sort: "",
};
export type Filters = typeof defaults;
export function selectOffers(all: Offer[], f: Filters) {
  const list = all.filter(
    (o) =>
      (!f.brand || o.brand === f.brand) &&
      (!f.kind ||
        f.kind === o.kind ||
        (f.kind === String(o.months) && o.kind === "fixed")) &&
      (!f.budget || minimum(o) <= Number(f.budget)) &&
      (!f.theme || o.themes.includes(f.theme)) &&
      normalize(
        [o.brand, o.name, o.contents, o.audience, o.label, ...o.themes].join(
          " ",
        ),
      ).includes(normalize(f.search)),
  );
  switch (f.sort) {
    case "first":
      return list.sort((a, b) => a.first - b.first || minimum(a) - minimum(b));
    case "high":
      return list.sort((a, b) => b.first - a.first);
    case "min":
      return list.sort((a, b) => minimum(a) - minimum(b));
    case "brand":
      return list.sort((a, b) => a.brand.localeCompare(b.brand, "fr"));
    case "recent":
      return list.sort((a, b) => b.checked.localeCompare(a.checked));
    default:
      return list;
  }
}
export function group(list: Offer[]) {
  const map = new Map<string, Offer[]>();
  for (const o of list) {
    if (!map.has(o.slug)) map.set(o.slug, []);
    map.get(o.slug)!.push(o);
  }
  return [...map.values()];
}
export function suggest(list: Offer[], f: Filters) {
  const sorted = selectOffers(list, { ...f, sort: "min" }),
    brands = new Set<string>();
  return sorted
    .filter((o) => {
      if (brands.has(o.brand)) return false;
      brands.add(o.brand);
      return true;
    })
    .slice(0, 3);
}
