import { interpret } from "./article-search";
import { parisDay } from "./deal-archive";
// Never transmit free text. Unknown terms collapse to a single bucket.
const brands =
  "clarins dyson ninja apple samsung lego nuxe biotyfull occitane ricaud vtech tefal moulinex philips sony adidas nike weleda caudalie barbie playmobil lenovo xiaomi hp asus jbl bose rituals adopt huawei".split(
    " ",
  );
const merchants =
  "carrefour prozis amazon greenweez yesstyle leclerc lidl darty cdiscount boulanger action zooplus manomano fnac spartoo auchan sephora".split(
    " ",
  );
const products =
  "poussette aspirateur cadeau jouet enfant fille garcon maman homme femme bebe box beaute sansabonnement sansachat sansreseaux creme antiage visage telephone parfum maquillage casque airfryer sac chaussure couche promo montre tablette voiture robot chocolat cafe the velo ordinateur pc portable imprimante ecran drone friteuse livre peluche parfum solaire maison jardin chat chien shampooing shampoing echantillon gratuit voyage vetement robe bijou coffret calendrier console switch ps5".split(
    " ",
  );
const dictionary = new Set([...brands, ...merchants, ...products]);
export function dimensions(q: string) {
  const { terms, kind, min, max, strict, off } = interpret(q);
  const safe = terms.filter((t) => dictionary.has(t)).slice(0, 6);
  const budget =
    min && max <= 1000000
      ? "entre " + min / 100 + " et " + max / 100 + " €"
      : [
          min > 0 && min <= 1000000 ? "plus de " + (min - 1) / 100 + " €" : "",
          max <= 1000000
            ? (strict ? "moins de " : "max ") + max / 100 + " €"
            : "",
        ]
          .filter(Boolean)
          .join(" ");
  const label =
    [
      kind === "test-gratuit" ? "test gratuit" : kind?.replace("-", " "),
      ...safe.map(
        (w) =>
          (
            ({
              sansachat: "sans achat",
              sansabonnement: "sans abonnement",
              sansreseaux: "sans réseaux sociaux",
            }) as Record<string, string>
          )[w] || w,
      ),
      budget,
      off && off <= 100 ? Math.floor(off) + " %" : "",
    ]
      .filter(Boolean)
      .join(" ") || "Autres recherches";
  return {
    label,
    brand: safe.find((t) => brands.includes(t)),
    merchant: safe.find((t) => merchants.includes(t)),
    product: safe.find((t) => products.includes(t) && !t.startsWith("sans")),
    budget,
  };
}
export type Metric = ReturnType<typeof dimensions> & {
  day: string;
  volume: number;
  clicks: number;
  results: number;
  empty: number;
  near: number;
};
export const shift = (day: string, n: number) =>
  new Date(Date.parse(day) + n * 86400000).toISOString().slice(0, 10);
export function summarize(rows: Metric[], from: string, to = parisDay()) {
  const prev = shift(
    from,
    -1 - Math.round((Date.parse(to) - Date.parse(from)) / 86400000),
  );
  const current = rows.filter((a) => a.day >= from && a.day <= to),
    old = rows.filter((a) => a.day >= prev && a.day < from);
  function group(
    list: Metric[],
    key: "label" | "product" | "merchant" | "budget" | "brand",
  ) {
    const map = new Map<string, Metric>();
    for (const a of list) {
      const k = a[key];
      if (!k) continue;
      const b = map.get(k);
      if (!b) map.set(k, { ...a, label: k });
      else {
        b.volume += a.volume;
        b.clicks += a.clicks;
        b.empty += a.empty;
        if (a.day > b.day) {
          b.day = a.day;
          b.results = a.results;
          b.near = a.near;
        }
      }
    }
    return Array.from(map.values()).sort((a, b) => b.volume - a.volume);
  }
  const sum = (list: Metric[]) => list.reduce((v, r) => v + r.volume, 0);
  const previous = new Map(group(old, "label").map((a) => [a.label, a]));
  const top = group(current, "label").map((a) => {
    const last = previous.get(a.label);
    const before = last?.volume || 0;
    const reason =
      a.label === "Autres recherches"
        ? ""
        : last?.results && !a.results
          ? "Résultats disparus, vérifier les offres terminées"
          : a.empty && a.budget
            ? "Budget peu couvert"
            : a.empty
              ? "Sans résultat"
              : a.results < 3 && a.brand
                ? "Marque peu couverte"
                : a.volume >= 3 && a.volume >= before * 1.5
                  ? "En progression"
                  : a.volume >= 3
                    ? "Comparatif ou sélection"
                    : "";
    return { ...a, before, reason };
  });
  return {
    total: sum(current),
    previous: sum(old),
    top,
    brands: group(current, "brand"),
    products: group(current, "product"),
    merchants: group(current, "merchant"),
    budgets: group(current, "budget"),
  };
}
