import test from "node:test";
import assert from "node:assert/strict";
import { homeTestCard } from "../src/app/refonte-preview/homeTestCard";
import type { Campaign } from "../src/lib/test-campaign";

const base: Campaign = {
  slug: "gloss", n: "Gloss au miel", b: "123 Cosmé", p: "Panel", kind: "Test produit",
  t: "", c: [], image: "", alt: "", closed: false, date: "", u: 0,
};

test("appel chiffré sans modifier la campagne ni doubler la marque", () => {
  const x = Object.freeze({ ...base, q: 10, n: "Gloss au miel 123 Cosmé" });
  assert.equal(homeTestCard(x, "", "")?.title, "10 testeurs recherchés pour le gloss au miel 123 Cosmé");
  assert.equal(homeTestCard(base, "", "")?.badge, "TEST PRODUIT");
  assert.equal(homeTestCard({ ...base, kind: "Guide" }, "", ""), undefined);
});

test("une inscription gratuite seule ne suffit pas", () => {
  assert.doesNotMatch(homeTestCard(base, "Inscription gratuite", "")!.title, /gratuit/i);
  assert.match(homeTestCard(base, "Testez gratuitement ce gloss", "")!.title, /^Testez gratuitement/);
});

test("échantillons anciens, frais et remboursement", () => {
  const x = { ...base, kind: "Échantillon", n: "123 Cosmé : un échantillon gratuit" };
  assert.equal(homeTestCard(x, "", "")?.badge, "ÉCHANTILLON GRATUIT");
  for (const terms of ["0,02 € de frais d’envoi", "achat obligatoire", "hors livraison", "Livraison : 3 €"]) {
    const card = homeTestCard(x, "", terms)!;
    assert.equal(card.badge, "ÉCHANTILLON");
    assert.doesNotMatch(card.title, /gratuit/i);
  }
  assert.equal(homeTestCard({ ...x, c: [8] }, "", "")?.badge, "ÉCHANTILLON");
});
