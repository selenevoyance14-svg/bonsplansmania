import { offerHasEnded, parisDay } from "./deal-archive";

type Guide = {
  meta: {
    slug: string; category: string; date: string; published: boolean;
    expired?: boolean; archiveOnly?: boolean; endDate?: string;
  };
  content: string;
};

function inSeason(slug: string, today: string) {
  if (/noel|secret-santa/.test(slug)) return /-(11-\d\d|12-(0\d|1\d|2[0-5]))$/.test(today);
  if (/nouvel-an|reveillon/.test(slug)) return today.slice(5, 7) === "12";
  return true;
}

// Respecter l'ordre du site, y compris les mises à jour sans remontée.
export function homeSelections<T extends Guide>(articles: T[], excluded: ReadonlySet<string>, now = new Date()): T[] {
  const today = parisDay(now);
  const firstDay = new Date(Date.parse(today) - 20 * 86400000).toISOString().slice(0, 10);
  const seen = new Set(excluded);
  const picks: T[] = [];
  for (const article of articles) {
    const { meta, content } = article;
    if (meta.category !== "guide" && meta.category !== "selection") continue;
    if (!meta.published || meta.expired || meta.archiveOnly || seen.has(meta.slug) || offerHasEnded(meta.endDate, now)) continue;
    const day = meta.date.slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day < firstDay || day > today) continue;
    if (!inSeason(meta.slug, today)) continue;
    // Un bouton répété pour le même produit ne suffit pas à en faire une sélection.
    const products = new Set(Array.from(content.matchAll(/(?:\(|href=["'])\/go\/([\w.-]+)/gi), m => m[1]));
    if (products.size < 2) continue;
    picks.push(article);
    seen.add(meta.slug);
  }
  return picks;
}

type Selection = { slug: string; date: string; endDate?: string };

export function dailyPicks<T extends Selection>(pool: T[], now: Date) {
  const today = parisDay(now);
  const day = Date.parse(today) / 86400000;
  const eligible = pool.filter(item => {
    const age = day - Date.parse(item.date.slice(0, 10)) / 86400000;
    return age >= 0 && age <= 20 && !offerHasEnded(item.endDate, now)
      && inSeason(item.slug, today);
  });
  const start = eligible.length > 4 ? (day * 2) % eligible.length : 0;
  const cards = eligible.slice(start).concat(eligible.slice(0, start)).slice(0, 4);
  const introductions = [
    "Mes idées pour trouver le cadeau qui lui fera plaisir.",
    "Vous hésitez entre plusieurs cadeaux ? Voici mes pistes pour choisir.",
    "Pour les petits plaisirs ou les grandes occasions, voici mes idées du jour.",
    "Un cadeau à trouver ? Je vous aide à faire le tri.",
  ];
  return { cards, intro: introductions[day % introductions.length] };
}
