import type { Article } from "@/lib/articles";
import { observed, recentObservation } from "@/lib/offer-observation";
import { priceState } from "@/lib/price-review";
import { reviewDue } from "@/lib/gift-freshness";
import { parisDay } from "@/lib/deal-archive";

// Un contrôle explicite prime sur les dates citées dans le texte.
export function carrefourDeadline({ meta, content }: Article, now: Date) {
  const merchant = meta.merchant || "";
  if (!/carrefour/i.test(merchant) || meta.expired || meta.archiveOnly) return 0;
  if (meta.priceReview) {
    const state = priceState(meta.priceReview, merchant, now.getTime(), meta.endDate);
    return state.current ? state.due : 0;
  }
  const day = observed(content.replace(/\| Offre du /gi, "| Relevé du "));
  if (!day || day > parisDay(now)) return 0;
  const due = reviewDue(day, merchant, meta.endDate);
  return now.getTime() < due ? due : 0;
}

export function recentMerchantPrice(article: Article, now = new Date()) {
  const merchant = article.meta.merchant || "";
  return /carrefour/i.test(merchant)
    ? carrefourDeadline(article, now) > 0
    : recentObservation(article.content, merchant, now);
}
