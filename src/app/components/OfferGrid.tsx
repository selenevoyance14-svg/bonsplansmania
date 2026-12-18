import PromoBoard from "./PromoBoard";
import { present } from "@/lib/promo-catalog";
import type { CodePromoOffer } from "@/lib/code-promo-offers";
export default function OfferGrid({
  offers,
  referenceTime,
  compact = false,
  page,
}: {
  offers: CodePromoOffer[];
  referenceTime?: string;
  referenceDate?: string;
  compact?: boolean;
  page?: number;
}) {
  const unique = new Map(
    offers
      .filter((o) => !o.archived)
      .map((o) => [o.brandSlug + ":" + o.id, present(o)]),
  );
  return (
    <PromoBoard
      items={[...unique.values()]}
      initial={referenceTime || new Date().toISOString()}
      compact={compact}
      page={page}
    />
  );
}
