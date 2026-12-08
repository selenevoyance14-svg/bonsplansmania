import { getArticleBySlug, isEffectivelyExpired } from "@/lib/articles";
import { PRODUCT_TESTS_GUIDE_2026 } from "@/lib/product-tests-guide-2026";

/** Un statut ancien « Campagne » sans clôture vérifiable ne prouve pas une candidature ouverte. */
export function getActiveProductTests() {
  return PRODUCT_TESTS_GUIDE_2026.filter((entry) => {
    const article = getArticleBySlug(entry.articleHref.replace("/article/", ""));
    if (!article || !article.meta.published || isEffectivelyExpired(article.meta)) return false;
    return entry.status === "Programme permanent" || Boolean(article.meta.endDate);
  });
}
