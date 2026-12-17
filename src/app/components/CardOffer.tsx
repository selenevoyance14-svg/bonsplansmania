"use client";

import {cents} from "@/lib/deal-model";
import ProductCardTitle from "./ProductCardTitle";
import {useAmazonOfferState} from "@/lib/amazon-offer-client";
import {cardOffer, liveCardAsin, type CardOfferData} from "@/lib/card-offer";

export default function CardOffer({article, mode}: {article: CardOfferData; mode: "title" | "price"}) {
  const asin = liveCardAsin(article);
  const live = useAmazonOfferState(asin);
  const {title, now, was, labelledReference, savings, unavailable} = cardOffer(article, live);
  const amount = article.priceInTitle && cents(now?.replace(/^dès\s+/i, "").replace(/ avec coupon$/i, ""));
  // For editorial titles, retain the wording around the matching amount.
  const match = amount && !article.productHeading && !article.multipleOffers
    ? article.title.match(/(?:à|dès)\s+(\d[\d\s]*(?:[.,]\d{1,2})?\s*€)/i) : null;
  const inline = match && cents(match[1]) === amount ? match : null;
  const techPrice = article.techProduct && cents(now) && (!asin || article.deal?.kind === "single" || live?.inStock === true);
  const inTitle = inline || (article.productHeading && !article.productHeading.title.includes("€") && (amount || techPrice));
  if (mode === "title") {
    if (article.productHeading) return <ProductCardTitle heading={article.productHeading} price={inTitle ? now : undefined} />;
    if (!inline) return <>{title}</>;
    const start = inline.index!;
    const suffix = article.title.slice(start + inline[0].length);
    return <span className="amazon-product-heading">{article.title.slice(0,start)}
      <strong className="tech-title-price">{inline[0]}</strong>{was && /^ au lieu de /i.test(suffix) ? null : suffix}
    </span>;
  }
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
