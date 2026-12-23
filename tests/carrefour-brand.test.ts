import { test } from "node:test";
import assert from "node:assert/strict";
import { live, marketFoieGrasActive, selectRows, type Row } from "../src/lib/carrefour-brand";
import { campaign, card } from "../src/lib/carrefour-brand-data";
import type { Article } from "../src/lib/articles";

test("Activation, fin à minuit à Paris, avec ou sans code", () => {
  const c = campaign()!;
  assert.ok(c.href.startsWith("/go/"));
  const start = Date.parse(c.starts),
    end = Date.parse(c.expires) + 1000;
  assert.equal(live(c, start - 1), null);
  assert.equal(live(c, start), c);
  assert.equal(live(c, end - 1), c);
  assert.equal(live(c, end), null);
  assert.equal(live(null, start), null);
  const club = { ...c, code: undefined };
  assert.equal(live(club, start), club);
});

test("Montant en caisse, avantages différés et filtres sur toute la liste", () => {
  const date = "2026-12-12";
  const now = Date.parse(date + "T15:00:00Z");
  const meta = {
    date,
    slug: "carrefour-lg-xboom-rnc5-enceinte-sono",
    title: "Jouet de démonstration",
    imageAlt: "Jouet de démonstration",
    image: "/fixture.jpg",
    price: "40 €",
    tags: ["jouets"],
    category: "bon-plan",
    merchant: "Carrefour",
  };
  const row = card({
    meta,
    content:
      "| Prix à payer | 40 € |\n| Avantage Club | 20 € |\n| Bon d’achat | 5 € |\n| Remboursement | 3 € |",
  } as Article);
  assert.equal(row.paid, 4000);
  assert.deepEqual(row.extras, [
    "20 € sur la carte Club",
    "5 € en bon d’achat ultérieur",
    "3 € remboursés plus tard",
  ]);
  const unknown: Row = {
    ...row,
    paid: undefined,
    department: "Autres",
    perks: [],
  };
  const rows = [
    ...Array(55).fill(unknown),
    row,
    { ...row, paid: 3000, perks: [] },
  ];
  assert.deepEqual(selectRows(rows, now, "Jouets", "Avantage carte"), [row]);
  for (const sort of ["asc", "desc"]) {
    const list = selectRows(rows, now, "", "", sort);
    assert.equal(list.at(-1)?.paid, undefined);
    assert.equal(list[0].paid, sort === "asc" ? 3000 : 4000);
  }
  assert.equal(selectRows([{ ...row, endDate: "2026-12-11" }], now).length, 0);
  assert.equal(selectRows([row], now + 3 * 86400000)[0].paid, undefined);
  assert.equal(
    card({ meta, content: "| Seuil | 40 € |" } as Article).paid,
    undefined,
  );
});

test("Le prix relevé reste lisible après 48 h sans reconduire une remise active", () => {
  const row = card({
    meta: {slug:"moulinex-uno-design-mk111ef1-cuiseur-riz-carrefour-2026", title:"Cuiseur à riz Moulinex", image:"/fixture.jpg", imageAlt:"Cuiseur à riz Moulinex", date:"2026-12-11", category:"bon-plan", merchant:"Carrefour", tags:["maison"], price:"29,99 €"},
    content: "| Relevé du 14 décembre 2026 | Carrefour |\n| Prix à payer affiché | **29,99 €**, dont écoparticipation |\n| Prix de référence | 49,99 €, prix barré affiché par Carrefour |\n| Remise immédiate | 20 €, soit 40 % |",
  } as Article);
  const [past] = selectRows([row], Date.parse("2026-12-17T10:00Z"));
  assert.equal(past.paid, undefined);
  assert.equal(past.recorded, 2999);
  assert.equal(past.before, 4999);
  assert.equal(past.checked, "2026-12-14");
});

test("Bons foie gras Market uniquement les 23 et 24 décembre à Paris", () => {
  const start = Date.parse("2026-12-23T00:00:00+01:00");
  const end = Date.parse("2026-12-25T00:00:00+01:00");
  assert.equal(marketFoieGrasActive(start - 1), false);
  assert.equal(marketFoieGrasActive(start), true);
  assert.equal(marketFoieGrasActive(end - 1), true);
  assert.equal(marketFoieGrasActive(end), false);
});
