import test from "node:test";
import assert from "node:assert/strict";
import { newestFirst } from "../src/lib/card-order";
import { multipleChoices } from "../src/lib/article-commerce";

test("Le slug départage les dates identiques entre deux pages", () => {
  const rows = Array.from({ length: 48 }, (_, index) => ({
    date: "2026-12-17",
    slug: "produit-" + (48 - index),
  }));
  const server = rows.slice().sort(newestFirst);
  const client = rows.reverse().sort(newestFirst);
  assert.deepEqual([...server.slice(0, 24), ...client.slice(24)], server);
});

test("Seuls les liens annexes déclarés sont exclus du décompte des offres", () => {
  const text = '[Produit](/go/achat) <a href="/go/conditions">Conditions</a>';
  assert.equal(multipleChoices(text), true);
  assert.equal(multipleChoices(text, ["conditions"]), false);
  assert.equal(multipleChoices(text + " [Variante](/go/achat-bleu)", ["conditions"]), true);
});
