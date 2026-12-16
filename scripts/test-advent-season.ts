import { test } from "node:test";
import assert from "node:assert/strict";
import {
  evaluate,
  select,
  defaults,
  type Entry,
} from "../src/lib/advent-season";
import { readSeason } from "../src/lib/advent-publication";
const day = "2027-10-10",
  time = Date.parse(day + "T11:00:00Z");
const sample: Entry = {
  variantVerified: true,
  year: 2027,
  brand: "LEGO",
  ref: "42698",
  variant: "test",
  name: "Étoilé",
  who: "Enfant",
  age: 6,
  world: "Jouets et constructions",
  label: "Test",
  state: "Disponible",
  seller: "Fnac",
  checked: day,
  until: "2027-11-10",
  price: 2500,
  alias: "local",
  verified: true,
  id: "test",
  key: "k",
  slug: "local",
  uid: "1",
  source: "https://example.org/set",
};
const row = (patch: Partial<Entry> = {}) =>
  evaluate({ ...sample, ...patch }, time, false);
test("Regroupement par variante, filtres et plafond inclus", () => {
  const r = [
    row(),
    row({ uid: "2", seller: "Amazon", price: 2490 }),
    row({ key: "b", price: 2501 }),
    row({ key: "c", price: undefined }),
  ];
  const f = {
    ...defaults,
    search: "42698",
    budget: "25",
    who: "Enfant",
    world: sample.world,
  };
  assert.deepEqual(select(r, f), [r.slice(0, 2)]);
  assert.equal(select(r, { ...f, age: "5" }).length, 0);
  assert.equal(
    select(r, { ...f, age: "6", search: "etoile", seller: "Amazon" })[0].length,
    1,
  );
  for (const sort of ["Prix croissant", "Prix décroissant"])
    assert.equal(select(r, { ...defaults, sort }).at(-1)?.[0].min, undefined);
});
test("Abonnement, stock, frais et conditions", () => {
  const plan = {
    months: 3,
    next: 1000,
    fees: 400,
    renewal: "mensuelle",
    cancel: "2027-11-01",
  };
  assert.equal(row().total, undefined);
  assert.equal(row({ plan, shipping: 200 }).total, 5100);
  assert.equal(select([row({ plan })], defaults).length, 0);
  assert.equal(row({ state: "Précommande" }).buy, true);
  for (const state of [
    "À vérifier",
    "Épuisé",
    "Offre terminée",
    "À venir",
  ] as const)
    assert.equal(row({ state }).buy, false);
  assert.equal(row({ freeEnd: "2027-10-09", shipping: 0 }).total, undefined);
  assert.equal(row({ asin: "1234567890" }).buy, false);
  assert.equal(
    evaluate({ ...sample, codeEnd: day }, Date.parse(day + "T22:00:00Z"), false)
      .min,
    undefined,
  );
});
test("Lecture de la bonne saison et contrôle de destination", () => {
  const x = { ...sample, offers: [sample] };
  const read = (year: number, url: string) =>
    readSeason(x, "local", year, day, { local: { url } }, "local");
  assert.equal(read(2027, sample.source!).length, 1);
  assert.equal(read(2028, sample.source!).length, 0);
  assert.equal(read(2027, "https://example.org/other").length, 0);
});
