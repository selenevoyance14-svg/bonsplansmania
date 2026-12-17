"use client";

import ProductCardTitle from "./ProductCardTitle";
import {useAmazonOffer} from "@/lib/amazon-offer-client";
import {cardOffer, liveCardAsin, type CardOfferData} from "@/lib/card-offer";

export default function CardOffer({article, mode}: {article: CardOfferData; mode: "title" | "price"}) {
  const asin = liveCardAsin(article);
  const live = useAmazonOffer(asin);
  const {title, now, was, labelledReference, savings, unavailable} = cardOffer(article, live);
  if (mode === "title") return article.productHeading ? <ProductCardTitle heading={article.productHeading} /> : <>{title}</>;
  if (unavailable) return <small>Indisponible sur Amazon</small>;
  if (!now) return asin ? <small>Voir le prix sur Amazon</small> : null;
  return <div className="bpm-card-h-price">
    <strong className={/gratuit/i.test(now) ? "bpm-card-h-price-now bpm-card-h-price-free" : "bpm-card-h-price-now"}>{now}</strong>
    {labelledReference && <small className="card-price-note">{labelledReference}</small>}
    {was && <del className="bpm-card-h-price-was">{was}</del>}
    {savings && <span className="bpm-card-h-chip">{savings}</span>}
    {article.priceNote && !live?.price && <small className="card-price-note">{article.priceNote}</small>}
  </div>;
}
