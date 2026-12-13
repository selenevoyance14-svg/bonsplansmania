import { offerHasEnded, parisDay } from "./deal-archive";

type Guide = {
  meta: {
    slug: string; category: string; date: string; published: boolean;
    expired?: boolean; archiveOnly?: boolean; endDate?: string;
  };
  content: string;
};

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
    if (/noel|secret-santa/.test(meta.slug) && !/-(11-\d\d|12-(0\d|1\d|2[0-5]))$/.test(today)) continue;
    // Un bouton répété pour le même produit ne suffit pas à en faire une sélection.
    const products = new Set(Array.from(content.matchAll(/(?:\(|href=["'])\/go\/([\w.-]+)/gi), m => m[1]));
    if (products.size < 2) continue;
    picks.push(article);
    seen.add(meta.slug);
    if (picks.length === 4) break;
  }
  return picks;
}
