"use client";

import {cents} from "@/lib/deal-model";
import ProductCardTitle from "./ProductCardTitle";
import {useAmazonOfferState} from "@/lib/amazon-offer-client";
import {cardOffer, liveCardAsin, type CardOfferData} from "@/lib/card-offer";

export default function CardOffer({article, mode}: {article: CardOfferData; mode: "title" | "price"}) {
  const asin = liveCardAsin(article);
  const live = useAmazonOfferState(asin);
  const {title, now, was, labelledReference, savings, unavailable} = cardOffer(article, live);
  const inTitle = article.techProduct && article.productHeading && !article.productHeading.title.includes("€")
    && cents(now) && (!asin || article.deal?.kind === "single" || live?.inStock === true);
  if (mode === "title") return article.productHeading ? <ProductCardTitle heading={article.productHeading} price={inTitle ? now : undefined} /> : <>{title}</>;
  if (unavailable) return <small>Indisponible sur Amazon</small>;
  if (!now && asin && live === undefined) return <small>Chargement du prix…</small>;
  if (!now) return asin ? <small>Voir le prix sur Amazon</small> : null;
  if (inTitle && !labelledReference && !was && !savings && !article.priceNote) return null;
  return <div className="bpm-card-h-price">
    {!inTitle && <strong className={/gratuit/i.test(now) ? "bpm-card-h-price-now bpm-card-h-price-free" : "bpm-card-h-price-now"}>{now}</strong>}
    {labelledReference && <small className="card-price-note">{labelledReference}</small>}
    {was && <del className="bpm-card-h-price-was">{was}</del>}
    {savings && <span className="bpm-card-h-chip">{savings}</span>}
    {article.priceNote && !live?.price && <small className="card-price-note">{article.priceNote}</small>}
  </div>;
}
