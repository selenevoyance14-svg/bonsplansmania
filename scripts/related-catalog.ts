import { isEffectivelyExpired, type ArticleMeta } from "../src/lib/articles";
import { ALL_DEAL_BRANDS } from "../src/lib/brand-filters";
import { relatedThemes, type RelatedArticle } from "../src/lib/related-articles";
const normalize = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const merchants = new Set(["amazon", "cdiscount", "darty", "lookfantastic", "greenweez", "yesstyle", "manomano", "mano-mano", "carrefour", "leclerc", "fnac", "bebeboutik", "cashback", "puericulture", "kbeauty"]);
const brands = [...new Map(ALL_DEAL_BRANDS.filter(b => !merchants.has(b.key)).map(b => [b.key, b])).values()];
export function toRelatedArticle(meta: ArticleMeta): RelatedArticle {
  const tags = meta.tags.map(normalize);
  const text = ` ${normalize(meta.title)} `;
  const matches = brands.filter(brand => brand.keywords.some(keyword => tags.includes(normalize(keyword)) || text.includes(` ${normalize(keyword)} `))).map(brand => brand.key);
  return { contest:meta.contest, campaign:meta.campaign, productHeading: meta.productHeading && { title: meta.productHeading.title, detail: meta.productHeading.detail, merchant: meta.productHeading.merchant }, slug: meta.slug, title: meta.title, category: meta.category, tags: meta.tags, brands: matches,
    themes: relatedThemes(meta.title, meta.tags), image: meta.image, imageAlt: meta.imageAlt,
    date: meta.date, updated: meta.updated, price: meta.price, published: meta.published,
    expired: isEffectivelyExpired(meta), archiveOnly: meta.archiveOnly, endDate: meta.endDate, evergreen: meta.evergreen };
}
