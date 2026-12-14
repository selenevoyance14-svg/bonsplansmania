import { test } from "node:test";
import assert from "node:assert/strict";
import { prozisPrice } from "../src/lib/brand-price";
import type { Article } from "../src/lib/articles";

test("Prozis : le prix correspond au tableau et les codes restent explicites", () => {
  const row = {
    meta:{slug:"prozis-whey-opportunity-free-bonsmania-decembre-2026", title:"Whey", category:"bon-plan", merchant:"Prozis", date:"2026-12-13", price:"29,20 €", prix_origine:"72,99 €"},
    content:"| Produit avant codes | 72,99 € |\n| Prix après codes, hors port | 29,20 € |",
  } as Article;
  assert.equal(prozisPrice(row).price, "29,20 € au lieu de 72,99 €");
  assert.match(prozisPrice(row).priceNote!, /FREE .*BONSMANIA.*13\/12\/2026/);
  assert.deepEqual(prozisPrice({...row,content:"| Seuil de commande | 29,20 € |"}), {});
  assert.deepEqual(prozisPrice({...row,meta:{...row.meta, expired:true}}), {});
});
