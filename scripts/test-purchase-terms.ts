import { test } from "node:test";
import assert from "node:assert/strict";
import { purchaseTerms } from "../src/lib/article-commerce";

const meta = { slug: "exemple", title: "Coffret", description: "" };
const badge = "Conditions d’abonnement";

test("Les négations ne neutralisent que la mention concernée", () => {
  for (const content of ["Sans abonnement", "Pas d’abonnement", "Aucun abonnement"]) {
    assert.equal(purchaseTerms({ meta, content }), "");
  }
  assert.equal(purchaseTerms({ meta, content: "Sans abonnement pour le cadeau. Puis abonnement mensuel sans engagement." }), badge);
});

test("Une offre secondaire ne qualifie pas tout un guide", () => {
  const content = "[A](/go/a) [B](/go/b) Abonnement mensuel";
  const guide = { ...meta, schemaProduct: false };
  assert.equal(purchaseTerms({ meta: guide, content }), "");
  assert.equal(purchaseTerms({ meta: { ...guide, title: "Abonnement annuel" }, content }), badge);
  assert.equal(purchaseTerms({ meta: { ...guide, category: "box-beaute" }, content }), badge);
});
