import test from "node:test";
import assert from "node:assert/strict";
import {getArticleBySlug} from "../src/lib/articles";
import {purchaseTerms} from "../src/lib/article-commerce";
import {cardOffer} from "../src/lib/card-offer";
import {cardFields} from "../src/lib/card-fields";

test("Adopt sans code et offres qui exigent un coupon", () => {
  const article = getArticleBySlug("noel-adopt-3-parfums-30ml-2026")!;
  assert.doesNotMatch(purchaseTerms(article), /Code ou coupon/);
  for (const extra of ["Avec le code NOEL26", "Coupon à cocher", "Code promo requis"]) {
    assert.match(purchaseTerms({...article,content:article.content+"\n"+extra}), /Code ou coupon/);
  }
});
test("Ninja Darty affiche la référence fournisseur sans remise ni prix barré", () => {
  const a = getArticleBySlug("ninja-dualzone-dz801eu-76l-119-99-euros-darty-2026")!;
  const result = cardOffer({...a.meta,...cardFields(a)});
  assert.equal(result.now,"119,99 €");
  assert.match(result.labelledReference || "", /Prix conseillé fournisseur\s*: 199,99 €/);
  assert.equal(result.was,undefined);
  assert.equal(result.savings,undefined);
});
test("le guide Drive pointe vers les codes en cours et conserve Carrefour Courses", () => {
  const a = getArticleBySlug("carrefour-promotions-courses-maison-high-tech-2026")!;
  assert.doesNotMatch(JSON.stringify(a), /BINGO20/i);
  assert.ok(a.content.includes("/code-promo/carrefour"));
  assert.ok(a.content.includes("/go/"+a.meta.slug));
  assert.equal(a.meta.remount,false);
});
