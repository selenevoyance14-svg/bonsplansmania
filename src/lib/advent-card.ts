import type { Article } from "./articles";
import { expiresSoon, isEffectivelyExpired } from "./articles";
import { cardFields } from "./card-fields";
import { hasDirectMerchantCta, multipleChoices, withoutAmount } from "./article-commerce";
import { liveCardAsin } from "./card-offer";

export const isAdventCategory = (slug: string) => slug === "calendrier-avent" || slug === "calendrier";

export function adventCard(article: Article) {
  const { meta, content } = article;
  const { slug, title, description, date, image, imageAlt, category, price, endDate, tags, featured, readingTime } = meta;
  const expired = isEffectivelyExpired(meta);
  const fields = cardFields(article);
  const multipleOffers = fields.multipleOffers || multipleChoices(content, meta.supportAliases);
  const direct = !expired && !multipleOffers && hasDirectMerchantCta(meta)
    ? "/go/" + (meta.affiliateAlias || slug) : undefined;
  const card = {
    ...fields, slug, title, description, date, image, imageAlt, category, price, endDate, tags, featured, readingTime,
    categoryLabel: "Calendrier de l’Avent", categoryColor: "bon-plan",
    expired, expiresSoon: expiresSoon(meta), multipleOffers, direct,
    priceInTitle: !expired, advent: true,
  };
  if (!liveCardAsin(card)) return card;
  // Le montant du catalogue sert au tri. Le prix visible vient du relevé Amazon.
  return {
    ...card,
    title: withoutAmount(title).replace(/\s*[:–-]$/, ""),
    description: description.split(/(?<=[.!?])\s+/).filter(sentence => !sentence.includes("€")).join(" "),
  };
}
