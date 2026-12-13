import { extractPriceAmount, formatPriceLabel, parsePrice } from "./price";
import { amount as giftAmount } from "./gift-engine";

export interface SearchableArticle {
  slug: string;
  title: string;
  description: string;
  category: string;
  tags: string[];
  price?: string;
  expired?: boolean;
}

export function normalizeSearchText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/œ/g, "oe")
    .replace(/æ/g, "ae")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

const SEARCH_STOP_WORDS = new Set(["a", "au", "aux", "de", "des", "du", "en", "et", "la", "le", "les", "l", "d", "pour", "sur", "un", "une"]);
const GIFT_SHOPPING_CATEGORIES = new Set([
  "bon-plan",
  "bon-plan-beaute",
  "box-beaute",
  "calendrier",
  "calendrier-avent",
]);

type SearchBudget = {
  min?: number;
  max?: number;
  minInclusive: boolean;
  maxInclusive: boolean;
};

// Extraire les montants avant normalisation pour conserver les centimes et le signe €.
// Un âge ou un numéro de modèle doit rester un critère de recherche distinct.
function parseSearchBudget(query: string): { budget: SearchBudget; rest: string } | null {
  const match = /\b(moins de|plus de|sous|jusqu['’ ]à|maximum|max|entre)\s+(\d+(?:[.,]\d{1,2})?)\s*(?:(?:€|euros?)?\s*et\s*(\d+(?:[.,]\d{1,2})?)\s*)?(?:€|euros?\b)/i.exec(query.replace(/\s/g, " "));
  if (!match) {
    const range = /\b(\d+(?:[.,]\d{1,2})?)\s*(?:€|euros?)?\s*(?:à|a|-|et)\s*(\d+(?:[.,]\d{1,2})?)\s*(?:€|euros?\b)/i.exec(query);
    if (!range) return null;
    const amounts = range.slice(1).map(n => Number(n.replace(",", ".")));
    return {
      rest: query.replace(range[0], " "),
      budget: { min: Math.min(...amounts), max: Math.max(...amounts), minInclusive: true, maxInclusive: true },
    };
  }
  const keyword = match[1].toLowerCase();
  const amount = Number(match[2].replace(",", "."));
  const rest = query.slice(0, match.index) + " " + query.slice(match.index + match[0].length);
  if (keyword === "entre") {
    if (!match[3]) return null;
    const other = Number(match[3].replace(",", "."));
    return { rest, budget: { min: Math.min(amount, other), max: Math.max(amount, other), minInclusive: true, maxInclusive: true } };
  }
  if (keyword === "plus de") return { rest, budget: { min: amount, minInclusive: false, maxInclusive: true } };
  return { rest, budget: { max: amount, minInclusive: true, maxInclusive: !["moins de", "sous"].includes(keyword) } };
}

function matchesBudget(article: SearchableArticle, budget: SearchBudget, gift: boolean): boolean {
  const label = formatPriceLabel(article.price)?.split(/\s+au lieu de\s+/i)[0];
  // Une fourchette, une remise ou un montant cité dans un guide ne sont pas un prix d'achat.
  if (gift && (!label || !/^\d[\d\s]*(?:[.,]\d{1,2})?\s*€(?:\s*\([-−]?\d+\s*%\))?$/i.test(label))) return false;
  const amount = gift ? giftAmount(label) : parsePrice(article.price).nowAmount
    ?? extractPriceAmount(`${article.title} ${article.description}`);
  if (amount == null) return false;
  if (budget.min !== undefined) {
    if (budget.minInclusive ? amount < budget.min : amount <= budget.min) return false;
  }
  if (budget.max !== undefined) {
    if (budget.maxInclusive ? amount > budget.max : amount >= budget.max) return false;
  }
  return true;
}

export function searchArticles<T extends SearchableArticle>(articles: T[], query: string): T[] {
  const normalizedQuery = normalizeSearchText(query);
  if (!normalizedQuery) return [];

  const parsed = parseSearchBudget(query);
  const budget = parsed?.budget;
  const isGiftBudgetSearch = !!budget && /\bcadeaux?\b/.test(normalizedQuery);
  const age = normalizedQuery.match(/\b(\d+) ans?\b/)?.[1];
  const words = normalizeSearchText(parsed?.rest ?? query).replace(/\bcadeaux\b/g, "cadeau").split(" ").filter(Boolean);
  const terms = words.filter(word => !SEARCH_STOP_WORDS.has(word));
  const searchedTerms = terms.length ? terms : words;

  return articles
    .map((article, index) => {
      const title = normalizeSearchText(article.title);
      const description = normalizeSearchText(article.description);
      const tags = normalizeSearchText(article.tags.join(" "));
      const category = normalizeSearchText(article.category);
      const slug = normalizeSearchText(article.slug);
      const all = `${title} ${description} ${tags} ${category} ${slug}`;

      if (age && !new RegExp(`\\b${age} ans?\\b`).test([title,description,tags].join(" "))) return null;
      // Une recherche « cadeau + budget » doit proposer des articles que le
      // lecteur peut réellement acheter dans cette tranche de prix. On écarte
      // donc les concours, tests, guides, comparatifs et codes promo génériques.
      if (isGiftBudgetSearch && (article.expired || !GIFT_SHOPPING_CATEGORIES.has(article.category))) {
        return null;
      }
      if (budget && !matchesBudget(article, budget, isGiftBudgetSearch)) return null;

      // Chaque mot peut se trouver dans un champ différent et une recherche au
      // pluriel retrouve aussi la forme singulière (ex. « glaçons »).
      const matches = searchedTerms.every((term) =>
        all.includes(term) || (term.length > 3 && term.endsWith("s") && all.includes(term.slice(0, -1)))
      );
      if (!matches) return null;

      let score = 0;
      if (title === normalizedQuery) score += 100;
      else if (title.includes(normalizedQuery)) score += 60;
      if (tags.includes(normalizedQuery)) score += 20;
      for (const term of searchedTerms) {
        if (title.includes(term)) score += 12;
        if (tags.includes(term)) score += 6;
        if (description.includes(term)) score += 3;
        if (slug.includes(term)) score += 2;
      }
      return { article, score, index };
    })
    .filter((result): result is { article: T; score: number; index: number } => result !== null)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map(({ article }) => article);
}
