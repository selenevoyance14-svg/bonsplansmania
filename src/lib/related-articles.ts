import { hasKnownProductFamily, sharesProductTopic } from "./seo-editorial";
import { priorityEligible, MANUAL_DEAL_CATEGORIES, offerHasEnded } from "./deal-archive";

export type RelatedArticle = {
  contest?: import("@/lib/contests").Contest;
  campaign?: import("@/lib/test-campaign").Campaign;
  productHeading?: Pick<import("./product-heading").ProductHeading, "title" | "detail" | "merchant">;
  slug: string; title: string; category: string; tags: string[]; brands: string[]; themes: string[];
  image: string; imageAlt: string; date: string; updated?: string; price?: string;
  published: boolean; expired?: boolean; archiveOnly?: boolean; endDate?: string; evergreen?: boolean;
};
export type RelatedCatalog = { version: 1; articles: RelatedArticle[] };
const norm = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const generic = /^(amazon|cdiscount|darty|lookfantastic|lea nature|bon plan|bonplan|beaute|promo|promotion|202\d|bio|made in france|france|ete|hiver|homme|femme|guide|comparatif)$/;
export function relatedThemes(title: string, tags: string[]): string[] {
  const text = norm([title, ...tags].join(" "));
  const rules: Array<[string, RegExp]> = [
    ["soin-visage", /serum|creme|rides|visage|solaire|spf|demaquillant|lotion|soin peau/],
    ["cheveux", /cheveu|shampo|capillaire|boucleur|lisseur|seche cheveux/],
    ["rasage", /rasoir|rasage|barbe|epilat|oneblade/],
    ["dentaire", /dentaire|dentifrice|brosse a dents|sonicare|oral b/],
    ["maquillage", /maquillage|blush|mascara|levres|fard|fond de teint|vernis/],
    ["parfum", /parfum|eau de toilette|fragrance/],
    ["box-beaute", /box beaute|biotyfull|blissim|glowria|prescription lab/],
    ["bebe", /bebe|puericulture|poussette|siege auto|couche|biberon/],
    ["jouets", /jouet|lego|peluche|poupee|playmobil|jeu de societe|play doh|puzzle/],
    ["tech", /smartphone|ordinateur|casque|ecouteur|bluetooth|console|jeu video|ps5|switch|televiseur/],
    ["cuisine", /airfryer|air fryer|friteuse|multicuiseur|blender|cafetiere|cafe|poele|casserole|grille pain/],
    ["maison", /aspirateur|lave linge|purificateur|radiateur|meuble|linge|decoration|sapin/],
    ["jardin", /jardin|piscine|parasol|robot tondeuse|tracteur|gazon|debroussailleuse|camping/],
    ["animaux", /(?:^| )(?:chat|chien|litiere|croquette|purina|animal)/],
    ["mode", /vetement|legging|debardeur|sweat|chaussure|basket|sac|montre|bijou|foulard/],
    ["alimentation", /chocolat|alimentation|courses|surgeles|biscuit|fromage|miel/],
    ["voyage", /voyage|sejour|hotel|vacances/],
    ["budget", /cashback|budget|aides caf|prime|parrainage/],
  ];
  return rules.filter(([, re]) => re.test(text)).map(([key]) => key);
}
export function relatedIsActive(article: RelatedArticle, now = new Date()): boolean {
  if (!article.published || article.expired || article.archiveOnly) return false;
  if (MANUAL_DEAL_CATEGORIES.has(article.category)) return true;
  return !offerHasEnded(article.endDate, now);
}
const common = (a: string[], b: string[]) => a.some(value => b.includes(value));
function meaningfulTags(article: RelatedArticle): string[] {
  return article.tags.map(norm).filter(tag => !generic.test(tag) && !/\b20\d\d\b/.test(tag));
}
/** Active initial cards keep their slot. Replacements must match the missing card's type and theme. */
export function resolveRelatedArticles(catalog: RelatedCatalog, sourceSlug: string, slots: string[], excluded: string[] = [], now = new Date()): RelatedArticle[] {
  const bySlug = new Map(catalog.articles.map(article => [article.slug, article]));
  const source = bySlug.get(sourceSlug);
  if (!source) return [];
  const isRelevant = (candidate: RelatedArticle) => priorityEligible(candidate,now) && (!hasKnownProductFamily(source) || sharesProductTopic(source, candidate));
  const uniqueSlots = [...new Set(slots)].slice(0, 3);
  const reserved = new Set(uniqueSlots.filter(slug => { const a = bySlug.get(slug); return a && priorityEligible(a,now) && relatedIsActive(a, now); }));
  const used = new Set([sourceSlug, ...excluded]);
  const result: RelatedArticle[] = [];
  for (const slug of uniqueSlots) {
    const original = bySlug.get(slug);
    if (original && relatedIsActive(original, now) && isRelevant(original) && !used.has(slug)) {
      result.push(original); used.add(slug); continue;
    }
    const anchor = original ?? source;
    const anchorTags = meaningfulTags(anchor);
    const candidates = catalog.articles.filter(candidate => {
      if (used.has(candidate.slug) || reserved.has(candidate.slug) || !relatedIsActive(candidate, now) || candidate.category !== anchor.category || !isRelevant(candidate)) return false;
      return anchor.themes.length ? common(anchor.themes, candidate.themes) : common(anchorTags, meaningfulTags(candidate));
    }).map(article => ({ article, brand: common(anchor.brands, article.brands) ? 1 : 0,
      tags: meaningfulTags(article).filter(tag => anchorTags.includes(tag)).length,
      date: Date.parse(article.updated || article.date) || 0,
    })).sort((a, b) => b.brand - a.brand || b.tags - a.tags || b.date - a.date || a.article.slug.localeCompare(b.article.slug));
    const replacement = candidates[0]?.article;
    if (replacement) { result.push(replacement); used.add(replacement.slug); }
  }
  return result;
}
