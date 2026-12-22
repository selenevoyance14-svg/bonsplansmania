import assert from "node:assert/strict";
import { todayCopy } from "../src/app/refonte-preview/todayCopy";
import { offerLink } from "../src/app/refonte-preview/offerLink";
import type { Article } from "../src/lib/articles";

const product = {
  meta: {
    slug: "produit-test", affiliateAlias: "variante-test", merchant: "Boutique",
    title: "Armoire", description: "Livraison selon adresse.", category: "bon-plan",
    productHeading: {title: "Armoire", detail: "Blanche", intro: "", merchant: "Boutique"},
  }, content: "",
} as Article;

for (const content of ["", "Avantage fidélité avec la carte"]) {
  const copy = todayCopy({...product, content});
  assert.equal(copy.internal, false);
  for (const position of ["home_latest", "home_highlight", "home_merchant"]) {
    const link = offerLink(product.meta, !copy.internal, position);
    assert.equal(link.href, "/go/variante-test");
    assert.equal(link.rel, "nofollow sponsored noopener");
    assert.equal(link.target, "_blank");
  }
}
assert.equal(offerLink(product.meta, false, "home_latest").href, "/article/produit-test");
assert.equal(offerLink({...product.meta, affiliateAlias: undefined}, true, "home_latest").href, "/go/produit-test");

const today = new Date();
const checked = today.toLocaleDateString("sv-SE", {timeZone:"Europe/Paris"});
const content = "Prix relevé le " + today.toLocaleDateString("fr-FR", {dateStyle:"long", timeZone:"Europe/Paris"});
const reviewed = {
  ...product.meta, price:"10 €", prix_origine:"17,99 €", referenceLabel:"Prix de comparaison",
  priceReview: {checked, status:"confirmed" as const, note:"Vendu par la boutique."},
};
const offer = todayCopy({meta:reviewed, content});
assert.equal(offer.show, true);
assert.equal(offer.before, "17,99 €");
assert.equal(offer.note, "");
assert.equal(todayCopy({meta:{...reviewed, deliveryPrice:"Port et délai à vérifier", seller:"Vendu lors du contrôle"},content}).note,"");
assert.equal(todayCopy({meta:{...reviewed, priceReview:{...reviewed.priceReview,note:"Tarif sans abonnement."}},content}).note,"Achat unique");
assert.equal(todayCopy({meta:{...reviewed, priceReview:{...reviewed.priceReview,status:"pending"}},content}).show,false);
assert.equal(todayCopy({meta:{...reviewed, priceReview:{...reviewed.priceReview,checked:"2020-01-01"}},content}).show,false);

import { carrefourDeadline, recentMerchantPrice } from "../src/app/refonte-preview/merchantFreshness";

const carrefour: Article = {
  ...product,
  meta: {
    ...product.meta, merchant: "Carrefour", date: "2026-12-21",
    priceReview: { checked: "2026-12-20", status: "confirmed", note: "Prix TTC" },
  },
};
const noon = new Date("2026-12-21T12:00:00+01:00");
const due = Date.parse("2026-12-22T00:00:00+01:00");
assert.equal(carrefourDeadline(carrefour, noon), due);
assert.equal(recentMerchantPrice(carrefour, new Date(due - 1)), true);
assert.equal(recentMerchantPrice(carrefour, new Date(due)), false);
assert.equal(recentMerchantPrice(carrefour, new Date("2026-12-18")), false);
for (const override of [{expired:true}, {archiveOnly:true}, {endDate:"2026-12-20"},
  {priceReview:{...carrefour.meta.priceReview!, status:"pending" as const}}]) {
  assert.equal(recentMerchantPrice({...carrefour, meta:{...carrefour.meta,...override},
    content:"Prix relevé le 21 décembre 2026"}, noon), false);
}
const legacy = {...carrefour, meta:{...carrefour.meta, priceReview:undefined}};
assert.equal(recentMerchantPrice(legacy, noon), false);
assert.equal(recentMerchantPrice({...legacy, content:"Prix relevé le 21 décembre 2026"}, noon), true);
assert.equal(recentMerchantPrice({...carrefour, meta:{...carrefour.meta, merchant:"Prozis"}}, noon), false);
