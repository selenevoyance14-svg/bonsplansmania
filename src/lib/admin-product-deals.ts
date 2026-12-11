/** Cockpit-only inventory: never changes public articles or affiliate destinations.
 * Uses the existing offer category and recorded merchant; no new mandatory field.
 */
export type ProductRecord = {
  category: string;
  merchant?: unknown;
  affiliateUrl?: unknown;
  price?: unknown;
  amazonAsin?: unknown;
  contentType?: unknown;
  affiliateLinks?: unknown;
  hideAutomaticCtas?: unknown;
  published?: unknown;
  commercialDestinations?: number;
};
export type ProductClassification = { product: boolean; issue?: string };
const PRODUCT_CATEGORIES = new Set(["bon-plan", "bon-plan-beaute", "box-beaute"]);
const EXCLUDED_TYPES = new Set(["guide", "selection", "comparatif", "test", "concours", "code-promo"]);
export function classifyProductRecord(data: ProductRecord): ProductClassification {
  if (data.published === false) return { product: false };
  if (!PRODUCT_CATEGORIES.has(data.category) || EXCLUDED_TYPES.has(String(data.contentType))) return { product: false };
  if ((data.commercialDestinations || 0) > 1 || data.hideAutomaticCtas === true || (Array.isArray(data.affiliateLinks) && data.affiliateLinks.length > 0)) return { product: false, issue: "Type à vérifier : plusieurs destinations ou présentation multi-produits" };
  if (data.contentType && data.contentType !== "product") return { product: false, issue: "Type de fiche non reconnu" };
  if (!data.contentType && !data.amazonAsin && !(typeof data.price === "string" && /^\d[\d\s.,]*\s*€(?:\s*\(|$)/.test(data.price.trim()))) return { product: false, issue: "Classement à vérifier : offre générale sans prix unitaire ou référence produit" };
  if (typeof data.merchant !== "string" || !data.merchant.trim()) return { product: false, issue: "Marchand non renseigné : attribution manuelle nécessaire" };
  if (typeof data.affiliateUrl !== "string" || !/^https?:\/\//i.test(data.affiliateUrl)) return { product: false, issue: "Lien commercial non renseigné" };
  return { product: true };
}
export function merchantKey(value: string): string {
  return value.trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("fr");
}
export type ProductViewDeal = { slug: string; merchant: string; productRecord?: boolean; expired?: boolean; updated: string; publishedAt?: string; activeRecord?: boolean };
export function activeProductDeals<T extends ProductViewDeal>(deals: T[]): T[] {
  return deals.filter((d) => d.productRecord && d.activeRecord !== false && !d.expired)
    .sort((a, b) => (b.publishedAt || b.updated).localeCompare(a.publishedAt || a.updated) || a.slug.localeCompare(b.slug));
}
export function productMerchantOptions(deals: ProductViewDeal[]) {
  const counts = new Map<string, { key: string; label: string; count: number }>();
  for (const deal of activeProductDeals(deals)) {
    const key = merchantKey(deal.merchant);
    const item = counts.get(key) || { key, label: deal.merchant.trim(), count: 0 };
    item.count++; counts.set(key, item);
  }
  return [...counts.values()].sort((a, b) => a.label.localeCompare(b.label, "fr"));
}
