"use client";

import {isOfferExpired} from "@/lib/article-commerce";
import {cents} from "@/lib/deal-model";
import ProductCardTitle from "./ProductCardTitle";
import {useAmazonOfferState} from "@/lib/amazon-offer-client";
import {cardOffer, liveCardAsin, type CardOfferData} from "@/lib/card-offer";

export default function CardOffer({article, mode}: {article: CardOfferData; mode: "title" | "price" | "status" | "reference"}) {
  const asin = liveCardAsin(article);
  const live = useAmazonOfferState(asin);
  const liveCalendar = asin && (article.category === "calendrier-avent" || article.category === "calendrier");
  const {title, now: rawPrice, was, labelledReference, savings, unavailable} = cardOffer(
    liveCalendar ? {...article, price: undefined, prix_origine: undefined} : article, live);
  const placeAtTop = article.priceInTitle ?? (article.category === "bon-plan" && !isOfferExpired(article));
  const now = placeAtTop ? rawPrice?.replace(/\s*\($/, "").replace(/^(?:à partir de|offres neuves dès)\s+/i, "dès ") : rawPrice;
  const offer = placeAtTop && now?.match(/^(?:dès\s+|≈\s*)?(\d[\d\s]*(?:[.,]\d{1,2})?\s*€)(?! de réduction| remboursé)/i);
  const amount = offer && cents(offer[1]);
  // Match the displayed offer, including prices refreshed after hydration.
  const editorial = placeAtTop && now && !article.productHeading;
  const heading = amount && live?.price ? title : article.title;
  const inline = editorial && amount
    ? Array.from(heading.matchAll(/(?:à\s+|dès\s+)?(\d+(?:[ \u00a0\u202f]\d{3})*(?:[.,]\d{1,2})?\s*€)/gi))
        .find(m => cents(m[1]) === amount)
    : undefined;
  // A discount is not a selling price. Keep the eligibility wording in the title.
  const benefit = editorial && !amount && now.match(/(?:[-−]\s*)?\d+(?:[.,]\d+)?\s*(?:%|€ de réduction)/i);
  const promotion = benefit && heading.match(/(?:[-−]\s*)?\d+(?:[.,]\d+)?\s*(?:%|€ de réduction)/i);
  const normalize = (value: string) => value.replace(/[-−\s]/g, "").toLowerCase();
  const highlight = inline || (promotion && normalize(promotion[0]) === normalize(benefit[0]) ? promotion : null);
  const append = editorial && amount && !highlight && ((/^dès\s/i.test(now) && !heading.includes("€"))
    || (!article.multipleOffers && !/€|\beuros?\b/i.test(heading)));
  const techPrice = article.techProduct && cents(now) && (!asin || article.deal?.kind === "single" || live?.inStock === true);
  const inTitle = highlight || append || (article.productHeading && !article.productHeading.title.includes("€") && (amount || techPrice));
  if (mode === "title") {
    if (article.productHeading) return <ProductCardTitle heading={article.productHeading} price={inTitle ? now : undefined} />;
    if (editorial && /^offres neuves dès/i.test(rawPrice || "")) return <span className="amazon-product-heading">{heading} <strong className="tech-title-price">{rawPrice}</strong></span>;
    if (append) return <span className="amazon-product-heading">{heading}
      <strong className="tech-title-price"> {/^(dès |≈)/i.test(now) ? now : `à ${now}`}</strong>
    </span>;
    if (!highlight) return <>{title}</>;
    const start = highlight.index!;
    const suffix = heading.slice(start + highlight[0].length);
    return <span className="amazon-product-heading">{heading.slice(0,start)}
      <strong className="tech-title-price">{highlight[0]}</strong>{was && /^ au lieu de /i.test(suffix) ? null : suffix}
    </span>;
  }
  // Never repeat a selected variant below a range or a multi-product headline.
  if (editorial && amount && !inTitle && (heading.includes("€") || article.multipleOffers)) return null;
  if (mode === "status" && inTitle) return null;
  if (mode === "reference" && !inTitle) return null;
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
