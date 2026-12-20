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
