import { offerHasEnded } from "./deal-archive";
import { getArticleBySlug, isEffectivelyExpired } from "@/lib/articles";
import { PRODUCT_TESTS_GUIDE_2026 } from "@/lib/product-tests-guide-2026";


export function getActiveProductTests() {
  return PRODUCT_TESTS_GUIDE_2026.filter((entry) => {
    const article = getArticleBySlug(entry.articleHref.replace("/article/", ""));
    if (!article || !article.meta.published || isEffectivelyExpired(article.meta)) return false;
    // Une sélection datée permet de présenter le test sans annoncer de clôture.
    if (entry.selectionDate) return !offerHasEnded(entry.selectionDate);
    return entry.status === "Programme permanent" || Boolean(article.meta.endDate);
  });
}
