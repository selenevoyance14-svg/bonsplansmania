import { getAllArticles } from "@/lib/articles";
import { ADVENT_CALENDARS_2026, type AdventCalendar2026 } from "@/lib/advent-calendars-2026";

const EXCLUDED_TERMS = ["comparatif", "jeu concours", "concours", "bière", "biere"];
const FEATURED_LAST_BRANDS = ["glowria"];
const BRAND_ALIASES: Array<[string, string[]]> = [
  ["Adopt Parfums", ["adopt"]], ["Blissim", ["blissim"]], ["Clarins", ["clarins"]], ["Cottage", ["cottage"]],
  ["Essence", ["essence"]], ["Fleurance Nature", ["fleurance nature", "fleurance-nature"]], ["Labello", ["labello"]], ["L'Occitane", ["l'occitane", "loccitane"]],
  ["L'Oréal Paris", ["l'oréal", "l'oreal"]], ["LOOKFANTASTIC", ["lookfantastic"]],
  ["Marie Claire", ["marie claire", "my beauty factory"]], ["Maybelline New York", ["maybelline"]],
  ["MiiN Cosmetics", ["miin"]], ["Payot", ["payot"]], ["Revolution Beauty", ["revolution"]],
  ["Dr Pierre Ricaud", ["dr pierre ricaud", "pierre ricaud"]],
  ["Weleda", ["weleda"]],
];

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" }).format(new Date(`${value}T12:00:00`));
}
function classify(searchable: string) {
  const universes: string[] = [];
  if (/parfum|brume/.test(searchable)) universes.push("Parfums");
  if (/maquillage|vernis|rouge à lèvres|rouge a levres/.test(searchable)) universes.push("Maquillage");
  if (/soin|beauté|beaute|cosmétique|cosmetique|k-beauty/.test(searchable)) universes.push("Beauté et soins");
  if (/bougie|senteur/.test(searchable)) universes.push("Bougies et senteurs");
  if (/bain|enfant|princesse|disney/.test(searchable)) universes.push("Enfant");
  const audiences = /homme|for him|shades of him/.test(searchable) ? ["Homme"] : /enfant|princesse|disney/.test(searchable) ? ["Enfant"] : ["Femme et mixte"];
  return { universes: universes.length ? [...new Set(universes)] : ["Beauté et soins"], audiences };
}
function brandFor(searchable: string, title: string): string {
  return BRAND_ALIASES.find(([, aliases]) => aliases.some((alias) => searchable.includes(alias)))?.[0] || title.split(":")[0].replace(/^Calendrier de l[’']Avent\s+/i, "").trim();
}
function availabilityFor(searchable: string): string {
  if (/précommande|precommande/.test(searchable)) return "Précommande";
  if (/à venir|a venir|prochainement disponible/.test(searchable)) return "À venir";
  return "Disponible";
}

export function getArticleMerchantRedirect(articleHref: string, fallback: string): string {
  const match = articleHref.match(/^\/article\/([a-z0-9]+(?:-[a-z0-9]+)*)$/);
  return match ? `/go/${match[1]}` : fallback;
}

export function sortAdventCalendarsForFeatured<T extends AdventCalendar2026>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const aLastIndex = FEATURED_LAST_BRANDS.indexOf(a.brand.toLocaleLowerCase("fr"));
    const bLastIndex = FEATURED_LAST_BRANDS.indexOf(b.brand.toLocaleLowerCase("fr"));
    const aRank = a.brand.toLocaleLowerCase("fr") === "biotyfull box" ? -1 : aLastIndex === -1 ? 0 : aLastIndex + 1;
    const bRank = b.brand.toLocaleLowerCase("fr") === "biotyfull box" ? -1 : bLastIndex === -1 ? 0 : bLastIndex + 1;

    if (aRank !== bRank) return aRank - bRank;
    return a.brand.localeCompare(b.brand, "fr", { sensitivity: "base" })
      || a.name.localeCompare(b.name, "fr", { sensitivity: "base" });
  });
}

export function getAdventCalendarCatalog(): AdventCalendar2026[] {
  const curatedHrefs = new Set(ADVENT_CALENDARS_2026.map((item) => item.articleHref));
  const discovered = getAllArticles().flatMap(({ meta }): AdventCalendar2026[] => {
    if (meta.adventYear && meta.adventYear !== 2026) return [];
    if (meta.category !== "calendrier-avent" || meta.expired || !meta.affiliateUrl) return [];
    const searchable = `${meta.slug} ${meta.title} ${meta.description} ${meta.tags.join(" ")}`.toLocaleLowerCase("fr");
    if (EXCLUDED_TERMS.some((term) => searchable.includes(term)) || /calendrier (?:de l[’']|d[’']?)(?:après|apres|été|ete)/.test(searchable)) return [];
    const articleHref = `/article/${meta.slug}`;
    if (curatedHrefs.has(articleHref) || meta.slug === "calendrier-apres-prescription-lab-25-produits-59-euros-mai-2026") return [];
    const classification = classify(searchable);
    return [{ brand: brandFor(searchable, meta.title), name: meta.title.replace(/^bon plan\s+/i, "").trim(), price: meta.price || "Voir le prix actuel", contents: meta.description, status: availabilityFor(searchable), checkedAt: formatDate(meta.updated || meta.date), image: meta.image, imageAlt: meta.imageAlt, articleHref, merchantHref: `/go/${meta.affiliateAlias || meta.slug}`, ...classification }];
  });
  const catalog = new Map<string, AdventCalendar2026>();
  for (const item of ADVENT_CALENDARS_2026) {
    const searchable = `${item.brand} ${item.name} ${item.contents}`.toLocaleLowerCase("fr");
    catalog.set(`${item.articleHref}::${item.name}`, {
      ...item,
      merchantHref: getArticleMerchantRedirect(item.articleHref, item.merchantHref),
      ...classify(searchable),
    });
  }
  for (const item of discovered) catalog.set(`${item.articleHref}::${item.name}`, item);
  return sortAdventCalendarsForFeatured([...catalog.values()]);
}
