"use client";

import {cents} from "@/lib/deal-model";
import ProductCardTitle from "./ProductCardTitle";
import {useAmazonOfferState} from "@/lib/amazon-offer-client";
import {cardOffer, liveCardAsin, type CardOfferData} from "@/lib/card-offer";

export default function CardOffer({article, mode}: {article: CardOfferData; mode: "title" | "price"}) {
  const asin = liveCardAsin(article);
  const live = useAmazonOfferState(asin);
  const {title, now, was, labelledReference, savings, unavailable} = cardOffer(article, live);
  const offer = article.priceInTitle && now?.match(/^(?:dès\s+|≈\s*)?(\d[\d\s]*(?:[.,]\d{1,2})?\s*€)(?! de réduction)/i);
  const amount = offer && cents(offer[1]);
  // Match the displayed offer, including prices refreshed after hydration.
  const editorial = article.priceInTitle && now && !article.productHeading;
  const heading = amount ? title : article.title;
  const inline = editorial && amount
    ? Array.from(heading.matchAll(/(?:à\s+|dès\s+)?(\d+(?:[ \u00a0\u202f]\d{3})*(?:[.,]\d{1,2})?\s*€)/gi))
        .find(m => cents(m[1]) === amount)
    : undefined;
  // A discount is not a selling price. Keep the eligibility wording in the title.
  const benefit = editorial && !amount && now.match(/(?:[-−]\s*)?\d+(?:[.,]\d+)?\s*(?:%|€ de réduction)/i);
  const promotion = benefit && heading.match(/(?:[-−]\s*)?\d+(?:[.,]\d+)?\s*(?:%|€ de réduction)/i);
  const normalize = (value: string) => value.replace(/[-−\s]/g, "").toLowerCase();
  const highlight = inline || (promotion && normalize(promotion[0]) === normalize(benefit[0]) ? promotion : null);
  const append = editorial && amount && !highlight && (/^dès\s/i.test(now)
    || (!article.multipleOffers && !/€|\beuros?\b/i.test(heading)));
  const techPrice = article.techProduct && cents(now) && (!asin || article.deal?.kind === "single" || live?.inStock === true);
  const inTitle = highlight || append || (article.productHeading && !article.productHeading.title.includes("€") && (amount || techPrice));
  if (mode === "title") {
    if (article.productHeading) return <ProductCardTitle heading={article.productHeading} price={inTitle ? now : undefined} />;
    if (append) return <span className="amazon-product-heading">{heading}
      <strong className="tech-title-price"> {/^dès /i.test(now) ? "dès " + offer[1] : `à ${now}`}</strong>
    </span>;
    if (!highlight) return <>{title}</>;
    const start = highlight.index!;
    const suffix = heading.slice(start + highlight[0].length);
    return <span className="amazon-product-heading">{heading.slice(0,start)}
      <strong className="tech-title-price">{highlight[0]}</strong>{was && /^ au lieu de /i.test(suffix) ? null : suffix}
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
