import assert from "node:assert/strict";
import { expandEdition } from "../src/lib/beauty-box-catalog";
import { editions } from "../src/lib/box-editions";
import {
  paris,
  guideMonth,
  defaults,
  active,
  minimum,
  delivered,
  selectOffers,
  suggest,
  type Offer,
} from "../src/lib/box-plans";
const date = "2026-12-16",
  meta = { published: true, date };
const rows = editions.flatMap((e) => expandEdition(e, meta, date));
assert.equal(new Set(rows.map((o) => o.key)).size, rows.length);
for (const o of rows) assert.ok(active(o, o.checked), o.key);
// Cas de référence isolés du 3 décembre, indépendants du catalogue publié.
const base: Offer = {
  slug: "sapin",
  brand: "Biotyfull",
  name: "Noël",
  photo: "huit",
  alt: "8",
  contents: "soins",
  audience: "adultes",
  themes: ["Bio"],
  source: "fixture",
  checked: "2026-12-03",
  until: "2026-12-31",
  month: "2026-12",
  status: "verified",
  key: "sapin-12",
  href: "/go/huit",
  kind: "fixed",
  id: "12",
  months: 12,
  interval: 1,
  shipmentInterval: 1,
  first: 990,
  next: 3990,
  shipping: 0,
  laterShipping: 0,
  delivery: "Inclus",
  renewal: "auto",
};
const flex: Offer = {
  ...base,
  kind: "flex",
  key: "sapin-libre",
  id: "libre",
  months: 1,
  first: 5900,
  photo: "sapin",
  href: null,
};
assert.equal(minimum(base), 44880);
assert.equal(minimum({ ...base, first: 1700, next: 1700 }), 20400);
assert.equal(minimum({ ...base, first: 1650, next: 1990 }), 23540);
assert.equal(
  minimum({ ...base, first: 20000, next: 20000, interval: 12 }),
  20000,
);
assert.equal(delivered({ ...base, shipping: null }), null);
assert.equal(delivered({ ...flex, first: 890, shipping: 390 }), 1280);
assert.deepEqual(
  selectOffers([base, flex], {
    ...defaults,
    kind: "flex",
    theme: "Bio",
    search: "noel",
  }),
  [flex],
);
assert.deepEqual(
  selectOffers([base, flex], { ...defaults, budget: "2000" }),
  [],
);
assert.deepEqual(suggest([base, flex], { ...defaults, kind: "single" }), []);
assert.equal(active({ ...base, next: null }, date), false);
assert.equal(active({ ...base, status: "unavailable" }, date), false);
assert.equal(active(base, paris(new Date("2026-12-31T23:00:00Z"))), false);
assert.equal(paris(new Date("2026-12-31T22:59:59Z")), "2026-12-31");
assert.equal(guideMonth("box-beaute-janvier-2027-comparatif"), "2027-01");
assert.deepEqual(
  expandEdition(editions[0], { ...meta, expired: true }, date),
  [],
);
assert.deepEqual(expandEdition(editions[0], undefined, date), []);
console.log("Formules, échéances, archives et calendrier OK");

// Simulate the frontmatter of an unpublished, then verified, January edition.
import {
  publishedBox,
  getBeautyBoxCatalog,
} from "../src/lib/beauty-box-catalog";
import { group } from "../src/lib/box-plans";
const jan = "2027-01-01";
const publication = {
  ...meta,
  category: "box-beaute",
  slug: "nouvelle-box-test",
  affiliateAlias: "janvier-test",
  affiliateUrl: "https://example.org/partenaire",
};
const links = {
  "janvier-test": { url: publication.affiliateUrl },
  "option-test": { url: "https://example.org/option" },
};
const januaryPlan = {
  id: "libre",
  kind: "flex",
  months: 1,
  first: 1290,
  next: 1890,
  interval: 1,
  shipmentInterval: 1,
  shipping: 0,
  laterShipping: 0,
  delivery: "Inclus",
  renewal: "Mensuelle",
  direct: true,
};
const boxEdition = {
  month: "2027-01",
  status: "verified",
  checked: "2026-12-30",
  brand: "Marque test",
  name: "Janvier · simulation",
  source: "https://example.org/fiche",
  contents: "Soins de test",
  audience: "Simulation",
  themes: ["Soins"],
  plans: [
    januaryPlan,
    {
      ...januaryPlan,
      id: "achat",
      kind: "single",
      first: 2500,
      next: null,
      renewal: "Aucune",
      alias: "option-test",
      photo: "/images/test-option.jpg",
      alt: "Coffret test",
    },
  ],
};
const data = {
  boxEdition,
  image: "/images/test-janvier.jpg",
  imageAlt: "Image de test",
  affiliateLinks: [{ alias: "option-test", url: links["option-test"].url }],
};
const fresh = publishedBox(publication, data, "2026-12-31", links);
assert.equal(fresh.length, 2);
assert.equal(fresh[0].photo, data.image);
assert.equal(fresh[1].photo, "/images/test-option.jpg");
assert.equal(fresh[0].href, "/go/janvier-test");
assert.equal(fresh[1].href, "/go/option-test");
assert(!JSON.stringify(fresh).includes(publication.affiliateUrl));
assert.equal(fresh[0].until, "2027-01-31");
const view = (time: string) =>
  [...rows, ...fresh].filter((o) => active(o, paris(new Date(time))));
assert.deepEqual(view("2026-12-31T22:59:59Z"), rows);
const after = view("2026-12-31T23:00:00Z");
assert.deepEqual(after, fresh);
assert.equal(group(after).length, 1);
assert.equal(suggest(after, { ...defaults, kind: "single" })[0].first, 2500);
assert.equal(
  selectOffers(after, { ...defaults, budget: "2000" })[0].first,
  1290,
);
assert.equal(view("2027-01-31T23:00:00Z").length, 0);
assert.equal(rows.filter((o) => active(o, jan)).length, 0);
for (const changes of [
  { published: false },
  { expired: true },
  { archiveOnly: true },
  { date: "2027-02-01" },
  { endDate: "2026-12-31" },
]) {
  assert.deepEqual(
    publishedBox({ ...publication, ...changes }, data, jan, links),
    [],
  );
}
for (const changes of [
  { status: "pending" },
  { status: "unavailable" },
  { source: "" },
  { checked: "2027-01-02" },
  { checked: "2026-02-30" },
  { plans: [{ ...januaryPlan, first: null }] },
  { plans: [{ ...januaryPlan, status: "unavailable" }] },
]) {
  assert.deepEqual(
    publishedBox(
      publication,
      { ...data, boxEdition: { ...boxEdition, ...changes } },
      jan,
      links,
    ),
    [],
  );
}
assert.equal(publishedBox(publication, data, jan, {})[0].href, null);
assert.deepEqual(
  publishedBox(
    { ...publication, slug: editions[0].slug },
    { boxEdition: { status: "pending" } },
    date,
    links,
  ),
  [],
);
const expired = publishedBox(
  { ...publication, endDate: "2027-01-02" },
  data,
  jan,
  links,
);
assert.equal(expired.filter((o) => active(o, "2027-01-03")).length, 0);
const real = getBeautyBoxCatalog(paris());
assert(real.offers.every((o) => o.href === null || o.href.startsWith("/go/")));
console.log(
  "Passage de décembre à janvier, retrait, photos, alias et questionnaire OK",
);
