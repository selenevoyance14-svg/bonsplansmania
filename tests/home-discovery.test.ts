import assert from "node:assert/strict";
import test from "node:test";
import { dailyPicks, homeSelections } from "../src/lib/home-selections";
import { giftSearchLink, giftShortcut, GIFT_CAPS, GIFT_RECIPIENTS } from "../src/lib/gift-shortcuts";
import { eligible, emptyProfile, type Gift } from "../src/lib/gift-engine";
import { searchArticles } from "../src/lib/article-search";

const now = new Date("2026-12-13T12:00:00Z");
function guide(slug: string, content = "[Un](/go/a) [Deux](/go/b)") {
  return { meta: { slug, published: true, category: "guide", date: "2026-12-13" }, content };
}

test("les guides groupés distincts respectent l’ordre éditorial", () => {
  const items = [guide("vedette"), guide("solo", "[Un](/go/a) [Encore](/go/a?source=b)"),
    guide("a"), guide("a"), guide("b"), guide("c"), guide("d"), guide("e")];
  assert.deepEqual(homeSelections(items, new Set(["vedette"]), now).map(a => a.meta.slug), ["a", "b", "c", "d", "e"]);
});

test("aucune sélection en brouillon, échue, archivée, future ou trop ancienne", () => {
  const items = [{ published: false }, { expired: true }, { archiveOnly: true },
    { date: "2026-11-15" }, { date: "2026-12-14" }, { endDate: "2026-12-12" }, { category: "bon-plan" }]
    .map((fields, i) => ({ ...guide(String(i)), meta: { ...guide(String(i)).meta, ...fields } }));
  assert.deepEqual(homeSelections(items, new Set(), now), []);
  assert.deepEqual(homeSelections([guide("noel-parfums")], new Set(), new Date("2026-12-25T23:15:00Z")), []);
});

const gift: Gift = {
  id: "puzzle", title: "Puzzle cadeau", description: "", image: "", alt: "", brand: "Jeux", merchant: "Carrefour",
  href: "/article/puzzle", go: "/go/puzzle", price: 19.99, reference: null, referenceKind: null,
  checked: "2026-12-13", published: "2026-12-12", interests: ["Jouets"], minAge: 8,
  adultOnly: false, audiences: ["Enfant"], occasions: [],
};

test("chaque budget strict conserve les centimes, écarte le plafond, les prix inconnus et les anciens relevés", () => {
  for (const cap of GIFT_CAPS) {
    const profile = { ...emptyProfile, ...giftShortcut(new URLSearchParams("moins=" + cap)) };
    assert.equal(eligible({ ...gift, price: cap - 0.01 }, profile, +now), true);
    for (const price of [null, cap, cap + 1]) assert.equal(eligible({ ...gift, price }, profile, +now), false);
    assert.equal(eligible({ ...gift, price: 2, checked: "2026-12-01" }, profile, +now), false);
  }
});

test("les raccourcis reconnaissent les destinataires et préservent les univers existants", () => {
  for (const recipient of GIFT_RECIPIENTS) {
    assert.equal(giftShortcut(new URLSearchParams({ pour: recipient }))?.recipient, recipient);
  }
  for (const bad of ["moins=20abc", "moins=-5", "pour=inconnu", "age=8000", "univers=Mode&moins=10", ""])
    assert.equal(giftShortcut(new URLSearchParams(bad)), null);
});

test("la recherche cadeaux ne transmet que l’âge et le budget reconnus", () => {
  assert.equal(giftSearchLink("Adopt"), "/idees-cadeaux?marque=Adopt");
  const href = giftSearchLink("cadeau fille Alice 8 ans à moins de 20 €");
  assert.equal(href, "/idees-cadeaux?moins=20&age=8&pour=Enfant&public=Femme");
  const profile = { ...emptyProfile, ...giftShortcut(new URL(href!, "https://example.org").searchParams) };
  assert.equal(eligible(gift, profile, +now), true);
  assert.equal(eligible({ ...gift, minAge: 9 }, profile, +now), false);
});

const product = { slug: "jeu", title: "Cadeau fille de 8 ans", description: "Économisez 5 €", tags: [], category: "bon-plan", price: "19,99 € au lieu de 30 €" };
test("le signe euro, les centimes et l’âge ne faussent pas les résultats", () => {
  const products = [product, ...["20 €", "dès 8 €", "10 à 30 €", "10 € à 30 €", undefined].map(price => ({ ...product, price })),
    { ...product, expired: true }, { ...product, category: "concours" }, { ...product, category: "guide" }];
  for (const q of ["cadeau fille 8 ans à moins de 20 €", "cadeaux moins de 20 euros", "cadeau jusqu’à 19,99 €"])
    assert.deepEqual(searchArticles(products, q), [product]);
  assert.deepEqual(searchArticles(products, "cadeau moins de 19,99 €"), []);
});

test("la recherche classique et les fourchettes de prix restent disponibles", () => {
  const perfume = { ...product, title: "Parfum Adopt", price: "15 €" };
  assert.deepEqual(searchArticles([perfume, product], "Adopt"), [perfume]);
  for (const q of ["Parfum entre 15 et 20 euros", "Parfum 15 à 20 €"])
    assert.deepEqual(searchArticles([perfume, product], q), [perfume]);
});

import {multipleChoices,purchaseTerms,wheyExample} from "../src/lib/article-commerce";
import {priorityEligible} from "../src/lib/deal-archive";
test("cadeaux, thèmes et plafonds libres",()=>{
  for (const q of ["cadeau fille 8 ans","Clarins","jouets bébé","Secret Santa","cadeaux moins de 20 euros"]) assert.ok(giftSearchLink(q));
  assert.equal(giftShortcut(new URLSearchParams("moins=23.40"))?.budget,"23.39");
  assert.deepEqual(searchArticles([{...product,title:"Cadeau fille 18 ans"},product],"cadeau fille 8 ans"),[product]);
});
test("conditions et destinations",()=>{
  assert.equal(multipleChoices("[a](/go/a) [b](/go/b)"),true);
  assert.equal(multipleChoices("[a](/go/a) [a](/go/a)"),false);
  assert.equal(purchaseTerms({meta:{...product,title:"Prozis"},content:""}),"");
  assert.match(purchaseTerms({meta:{...product,slug:wheyExample},content:""}),/deux codes/);
  assert.equal(priorityEligible({slug:"black-friday-2026"},now),false);
  assert.equal(priorityEligible({slug:"a",endDate:"2026-12-12"},now),false);
});

import {recentObservation} from "../src/lib/offer-observation";
import {amount} from "../src/lib/gift-engine";
test("la date éditoriale seule ne confirme pas le prix",()=>{
  assert.equal(recentObservation("Mis à jour le 13 décembre 2026","Amazon",now),false);
  assert.equal(recentObservation("Prix relevé le 11 décembre 2026","Amazon",now),false);
  assert.equal(recentObservation("Prix relevé le 13 décembre 2026","Amazon",now),true);
  assert.equal(amount("10 € à 30 €"),null);
  assert.equal(amount("19,99 €"),19.99);
});

test("sélections stables dans la journée, deux nouveautés à minuit à Paris", () => {
  const pool = Array.from("abcdefgh", slug => guide(slug).meta);
  const today = dailyPicks(pool, now);
  assert.deepEqual(dailyPicks(pool, new Date("2026-12-13T22:59Z")), today);
  const tomorrow = dailyPicks(pool, new Date("2026-12-13T23:00Z"));
  assert.equal(new Set(today.cards).size, 4);
  assert.equal(tomorrow.cards.filter(card => !today.cards.includes(card)).length, 2);
  assert.notEqual(today.intro, tomorrow.intro);
  assert.deepEqual(dailyPicks(pool.slice(0, 2), now).cards, pool.slice(0, 2));
  assert.deepEqual(dailyPicks([guide("noel-cadeaux").meta], new Date("2026-12-26")).cards, []);
  assert.deepEqual(dailyPicks(pool, new Date("2027-01-03")).cards, []);
});

test("quatre sélections avec une seule nouveauté, puis après son expiration", () => {
  const grouped = (slug: string, category = "comparatif") => ({
    content: "", meta: { ...guide(slug).meta, category, date: "2026-10-01",
      guide: { products: ["a","b"].map(id => ({ id, offers: [{alias: id}] })) } }
  });
  const fresh = grouped("nouveau", "selection");
  const pool = homeSelections([
    {...fresh, meta: {...fresh.meta, date:"2026-12-13", endDate:"2026-12-13"}},
    ...["a","a","b","c","d","e","f","noel-cadeau","vedette"].map(s => grouped(s))
  ], new Set(["vedette"]), now).map(({meta, reserve}) => ({...meta, reserve}));
  const first = dailyPicks(pool, now).cards;
  assert.equal(first[0].slug, "nouveau");
  assert.equal(new Set(first.map(c => c.slug)).size, 4);
  const later = dailyPicks(pool, new Date("2027-01-15")).cards;
  assert.equal(new Set(later.map(c => c.slug)).size, 4);
  assert.ok(later.every(c => /^[a-f]$/.test(c.slug)));
});
