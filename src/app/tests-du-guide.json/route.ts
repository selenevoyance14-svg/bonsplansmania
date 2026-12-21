import { getArticlesByCategory, isEffectivelyExpired } from "@/lib/articles";
import { parisDay, offerHasEnded, validOfferEnd } from "@/lib/deal-archive";

export const dynamic = "force-static";

// Only dated calls for applications. A selection date alone is not a deadline.
export function GET() {
  const today = parisDay();
  const tests = getArticlesByCategory("test-gratuit").flatMap(({ meta }) => {
    const c = meta.campaign;
    if (!meta.published || meta.archiveOnly || isEffectivelyExpired(meta) ||
        meta.date.slice(0, 10) > today || !meta.image ||
        c?.kind !== "Test produit" || c.closed || !c.end || !validOfferEnd(c.end) || offerHasEnded(c.end)) return [];
    // Keep the earliest deadline for grouped campaigns and ambiguous midnight cutoffs.
    const eyeCare = meta.slug === "tests-eye-care-maquillage-120-places-decembre-2026";
    const end = eyeCare ? "2026-12-29" : c.end;
    const stop = meta.slug === "test-gouiran-beaute-3-masques-kocostar-decembre-2026" ? end : undefined;
    return [{
      slug: meta.slug, title: meta.title, image: meta.image,
      date: meta.date.slice(0, 10), end, stop,
    }];
  });
  return Response.json(tests.sort((a,b) => b.date.localeCompare(a.date)));
}
