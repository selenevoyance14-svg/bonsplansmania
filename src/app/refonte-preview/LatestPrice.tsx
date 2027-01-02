import { useAmazonOffer } from "@/lib/amazon-offer-client";
import { cardOffer, liveCardAsin } from "@/lib/card-offer";
import { snapshot, money, amazonReferenceLabel } from "@/lib/deal-model";
import { parsePrice } from "@/lib/price";
import type { Item } from "./LatestOffers";
import s from "./latest.module.css";

export default function LatestPrice({
  item,
  now,
}: {
  item: Item;
  now: number;
}) {
  const { meta: m, originalPrice, review, datedPrice, terms, liveOnly } = item;
  const asin = liveCardAsin(m);
  const live = useAmazonOffer(asin);
  if (m.amazonAsin) {
    if (!asin) return null;
    const sample = snapshot(
      asin,
      live,
      Math.max(now, live?.receivedAt ?? 0),
      m.deal?.kind === "single" ? m.deal.showObservedPrice : false,
    );
    if (!sample?.price)
      return sample?.available === false ? <>Indisponible sur Amazon</> : null;
    return (
      <Amount
        price={money(sample.price)}
        before={
          sample.available && sample.before ? money(sample.before) : undefined
        }
        label={amazonReferenceLabel(
          m.deal?.kind === "single" ? m.deal.basis : undefined,
        )}
        note={sample.dispatch || undefined}
      />
    );
  }
  // Le tarif du premier mois figure déjà avec le coût complet de l’engagement.
  if (m.price && terms.startsWith(m.price + " le 1er mois,")) return null;
  if (liveOnly || (!review && !datedPrice && terms) || !m.price) return null;
  const offer = cardOffer({
    ...m,
    prix_origine: originalPrice,
    referenceLabel: undefined,
  });
  return offer.now ? (
    <Amount
      price={offer.now}
      before={offer.was}
      label={m.referenceLabel || "Prix de référence"}
    />
  ) : null;
}
function Amount({
  price,
  before,
  label,
  note,
}: {
  price: string;
  before?: string;
  label: string;
  note?: string;
}) {
  const current = parsePrice(price).nowAmount,
    previous = parsePrice(before).nowAmount;
  const discount =
    current && previous && previous > current
      ? Math.round(100 * (1 - current / previous))
      : 0;
  return (
    <>
      <span className={s.price}>{price}</span>
      {discount > 0 && discount < 100 && (
        <>
          <span className={s.discount}>−{discount} %</span>
          <div className={s.ref}>
            {label} <del>{before}</del>
          </div>
        </>
      )}
      {note && <div className={s.ref}>{note}</div>}
    </>
  );
}
