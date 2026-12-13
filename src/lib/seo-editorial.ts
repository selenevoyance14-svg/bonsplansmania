/** Règles explicites : un programme, un coupon ou une sélection ne sont pas un produit. */
export function canDescribeProduct(meta: { category: string; amazonAsin?: string; schemaProduct?: boolean }): boolean {
  if (meta.schemaProduct === false) return false;
  if (!["bon-plan", "bon-plan-beaute", "test-avis", "test-produit"].includes(meta.category)) return false;
  return meta.schemaProduct === true || Boolean(meta.amazonAsin);
}

const genericTags = /^(?:20\d{2}|amazon|promo(?:tion)?s?|bons?-plans?|bon plan|bons plans|comparatif|selection|sélection|guide-d-achat|guide d'achat|test-gratuit|test gratuit|concours|beaute|beauté|maison|high-tech|philips|dyson|babyliss|remington)$/i;
const normalized = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const productFamilies = [
  /seche[ -]cheveux|multistyler|air[ -]?styler|airwrap|brosse soufflante/,
  /aspirateur|robot aspirateur/,
  /air[ -]?fryer|friteuse sans huile|friteuse a air/,
  /babyphone|ecoute.bebe/,
  /ecouteur|airpods|galaxy buds/,
];

/** Les familles explicites doivent aussi rester cohérentes après remplacement d’une carte expirée. */
export function hasKnownProductFamily(article: { title: string; tags: string[] }): boolean {
  const text = normalized([article.title, ...article.tags].join(" "));
  return productFamilies.some((family) => family.test(text));
}

/** Une marque commune ou le tag Amazon ne suffisent pas à recommander un produit. */
export function sharesProductTopic(source: { title: string; tags: string[] }, candidate: { title: string; tags: string[] }): boolean {
  return productTopicMatcher(source)(candidate);
}

type Topic = { title: string; tags: string[] };
export function productTopicMatcher(source: Topic): (candidate: Topic) => boolean {
  const sourceText = normalized([source.title, ...source.tags].join(" "));
  const family = productFamilies.find((pattern) => pattern.test(sourceText));
  if (family) return candidate => family.test(normalized([candidate.title, ...candidate.tags].join(" ")));
  const tags = new Set(source.tags.map(normalized).filter(tag => !genericTags.test(tag)));
  return candidate => candidate.tags.some(tag => tags.has(normalized(tag)));
}

/** Nouvelles fiches Amazon ponctuelles : découverte via les hubs, sans soumission automatique. */
export function isNewTransientAmazonDeal(meta: { date: string; category: string; evergreen?: boolean; amazonAsin?: string; affiliateUrl?: string }): boolean {
  return meta.date.slice(0, 10) > "2026-12-08"
    && ["bon-plan", "bon-plan-beaute"].includes(meta.category)
    && !meta.evergreen
    && Boolean(meta.amazonAsin || /(?:amazon\.|amzn\.|link\.amazon)/i.test(meta.affiliateUrl || ""));
}
