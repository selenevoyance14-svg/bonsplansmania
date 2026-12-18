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
