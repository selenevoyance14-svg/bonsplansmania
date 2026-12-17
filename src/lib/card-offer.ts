import {amazonReferenceLabel,snapshot,money,saving} from "./deal-model";
import { isOfferExpired, shouldHideAmazonPrice, withoutAmount } from "./article-commerce";
import { canUseLiveAmazonTitle, updateAmazonTitle } from "./amazon-title";
import { parsePrice, formatPriceLabel } from "./price";
import type { LiveAmazonOffer } from "./amazon-offer-client";

export interface CardOfferData {
  techProduct?: boolean;
  priceInTitle?: boolean;
  deal?: import("./deal-model").Deal;
  title: string;
  slug: string;
  category: string;
  description?: string;
  expired?: boolean;
  endDate?: string;
  productHeading?: import("@/lib/product-heading").ProductHeading;
    amazonAsin?: string;
  price?: string;
  prix_origine?: string;
  referenceLabel?: string;
  priceNote?: string;
  hideReferencePriceInTitle?: boolean;
  multipleOffers?: boolean;
}

const productCategories = new Set(["bon-plan","bon-plan-beaute","box-beaute","calendrier","calendrier-avent"]);
const simplePrice = /^\d[\d \u00a0\u202f]*(?:[.,]\d{1,2})?\s*€$/;

export function liveCardAsin(a: CardOfferData) {
  if (!a.amazonAsin || a.multipleOffers || isOfferExpired(a) || shouldHideAmazonPrice(a.slug)) return;
  if (a.techProduct && a.deal?.kind === "single") return a.amazonAsin;
  if (canUseLiveAmazonTitle(a.category, [a.title,a.description,a.slug].join(" "))) return a.amazonAsin;
}

// Le prix et sa référence doivent provenir du même relevé.
export function cardOffer(a: CardOfferData, live?: LiveAmazonOffer | null) {
  const product = productCategories.has(a.category) && !a.multipleOffers;
  if (isOfferExpired(a) || (a.deal?.kind==="single"?snapshot(a.amazonAsin||"",live)?.available===false:live?.inStock === false)) {
    return { title: product ? withoutAmount(a.title) : a.title, unavailable: live?.inStock === false };
  }
  if(a.deal?.kind==="single"){
    const o=snapshot(a.amazonAsin||"",live,Date.now(),a.deal.showObservedPrice)
    if (o?.price && o.available == null) return {title:a.title,now:money(o.price),labelledReference:o.dispatch}
    const gap=saving(o?.price,o?.before)
    return {title:a.title,now:o?.price?money(o.price):undefined,labelledReference:gap&&o?.before?amazonReferenceLabel(a.deal.basis)+" · "+money(o.before)+" · "+money(gap.difference)+" de moins ("+gap.percent+" %)":undefined}
  }
  const parsed = parsePrice(live?.price || a.price);
  const now = parsed.now;
  const before = formatPriceLabel(live?.price ? live.oldPrice || undefined : parsed.was || a.prix_origine);
  const comparable = product && now && simplePrice.test(now) && before && simplePrice.test(before)
    && !/après (?:cagnotte|remboursement)|revient à|bon d.achat/i.test(a.title);
  const previous = comparable ? parsePrice(before).nowAmount : undefined;
  const amount = parsed.nowAmount;
  const reference = previous && amount && previous > amount ? before : undefined;
  const labelledReference = !live?.price && reference && a.referenceLabel
    ? a.referenceLabel + " : " + reference : undefined;
  const was = labelledReference ? undefined : reference;
  const percent = was && previous && amount ? Math.round((1 - amount / previous) * 100) : undefined;
  let title = a.title.trim();
  if (product && now && /^dès\s/i.test(now) && !title.includes("€")) title += " " + now;
  if (product && now && simplePrice.test(now)) {
    if (live?.price) title = updateAmazonTitle(title, now);
    else if (!/€|\beuros?\b/i.test(title)) title += title.includes("%") ? " · " + now : " à " + now;
    if (was && !a.hideReferencePriceInTitle && !title.includes("au lieu de") &&
        (title.match(/€/g) || []).length === 1 && parsePrice(title).nowAmount === amount) {
      title = title.replace(/\d+(?:[.,]\d{1,2})?\s*€/, "$& au lieu de " + was);
    }
  }
  return {title, now, was, labelledReference, savings: percent && percent < 100 ? "−" + percent + "%" : undefined};
}
