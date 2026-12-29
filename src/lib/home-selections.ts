import { offerHasEnded, parisDay } from "./deal-archive";

type Guide = {
  meta: {
    slug: string; title?: string; category: string; date: string; published: boolean;
    guide?: { products: { id: string; offers: { available?: boolean; alias: string }[] }[] };
    expired?: boolean; archiveOnly?: boolean; endDate?: string;
  };
  content: string;
};

function inSeason(slug: string, today: string) {
  if (/fin-(?:annee-scolaire|ecole)|maitresse|atsem/.test(slug)) return ["05", "06", "07"].includes(today.slice(5, 7));
  if (/noel|secret-santa/.test(slug)) return /-(11-\d\d|12-(0\d|1\d|2[0-5]))$/.test(today);
  if (/nouvel-an|reveillon/.test(slug)) return today.slice(5, 7) === "12";
  return true;
}

// Respecter l'ordre du site, y compris les mises à jour sans remontée.
export function homeSelections<T extends Guide>(articles: T[], excluded: ReadonlySet<string>, now = new Date()): (T & { reserve?: boolean })[] {
  const today = parisDay(now);
  const firstDay = new Date(Date.parse(today) - 20 * 86400000).toISOString().slice(0, 10);
  const seen = new Set(excluded);
  const picks: T[] = [];
  const reserve: (T & { reserve?: boolean })[] = [];
  for (const article of articles) {
    const { meta, content } = article;
    if (meta.category !== "guide" && meta.category !== "selection" && meta.category !== "comparatif") continue;
    if (!meta.published || meta.expired || meta.archiveOnly || seen.has(meta.slug) || offerHasEnded(meta.endDate, now)) continue;
    const day = meta.date.slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day > today) continue;
    if (!inSeason(meta.slug, today)) continue;
    const ids = new Set(meta.guide?.products.filter(p =>
      p.offers.some(o => o.available !== false && o.alias)).map(p => p.id));
    if (day < firstDay || meta.category === "comparatif") {
      // Réserve durable : pas de campagnes ponctuelles ni de prix figés dans les titres.
      if (reserve.length < 12 && ids.size >= 2 && !meta.endDate &&
          !/noel|reveillon|nouvel-an|soldes|black-friday|fete-des-|prime-day|ventes-flash|rentree|saint-valentin/.test(meta.slug)
          && !/[€%]|\b20\d{2}\b/.test(meta.title || "")) {
        reserve.push({ ...article, reserve: true });
        seen.add(meta.slug);
      }
      continue;
    }
    // Un bouton répété pour le même produit ne suffit pas à en faire une sélection.
    const products = new Set(Array.from(content.matchAll(/(?:\(|href=["'])\/go\/([\w.-]+)/gi), m => m[1]));
    if (ids.size < 2 && products.size < 2) continue;
    picks.push(article);
    seen.add(meta.slug);
  }
  return [...picks, ...reserve];
}

type Selection = { reserve?: boolean; slug: string; date: string; endDate?: string };

export function dailyPicks<T extends Selection>(pool: T[], now: Date) {
  const today = parisDay(now);
  const day = Date.parse(today) / 86400000;
  const recent: T[] = [];
  const reserve: T[] = [];
  const seen = new Set<string>();
  for (const item of pool) {
    const age = day - Date.parse(item.date.slice(0, 10)) / 86400000;
    if (!(age >= 0) || seen.has(item.slug) || offerHasEnded(item.endDate, now) || !inSeason(item.slug, today)) continue;
    if (item.reserve) reserve.push(item);
    else if (age <= 20) recent.push(item);
    else continue;
    seen.add(item.slug);
  }
  function rotate(items: T[], count: number) {
    const start = items.length > count ? (day * Math.min(2, count)) % items.length : 0;
    return items.slice(start).concat(items.slice(0, start)).slice(0, count);
  }
  const cards = rotate(recent, 4);
  cards.push(...rotate(reserve, 4 - cards.length));
  const introductions = [
    "Mes idées pour trouver le cadeau qui lui fera plaisir.",
    "Vous hésitez entre plusieurs cadeaux ? Voici mes pistes pour choisir.",
    "Pour les petits plaisirs ou les grandes occasions, voici mes idées du jour.",
    "Un cadeau à trouver ? Je vous aide à faire le tri.",
  ];
  return { cards, intro: introductions[day % introductions.length] };
}
