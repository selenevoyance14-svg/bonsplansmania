import type {Article} from "./articles";
import {multipleChoices} from "./article-commerce";

export function cardFields({meta, content}: Article) {
  return {
    contest:meta.contest, campaign:meta.campaign,
    productHeading: meta.productHeading,
    referenceLabel: meta.referenceLabel,
    amazonAsin: meta.amazonAsin,
    prix_origine: /^\|[^|]*référence[^|]*\|.*(?:boutique officielle LEGO|autre marchand|moyenne sur 90 jours)/im.test(content)
      ? undefined : meta.prix_origine,
    hideReferencePriceInTitle: meta.hideReferencePriceInTitle,
    deal: meta.deal,
    multipleOffers: !!meta.guide || (!!meta.amazonAsin && !meta.deal && multipleChoices(content, meta.supportAliases)),
  };
}
