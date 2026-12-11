import assert from "node:assert/strict";
import { test } from "node:test";
import fs from "node:fs";
import matter from "gray-matter";
import { classifyProductRecord, activeProductDeals, productMerchantOptions, merchantKey } from "../src/lib/admin-product-deals";

const old = { slug: "ancienne", merchant: "Prozis", category: "bon-plan", contentType: "product", price: "30 €", affiliateUrl: "https://prozis.com/abc", published: true };
test("recorded product type, existing offer category and multi-product selection", () => {
  assert.equal(classifyProductRecord(old).product, true);
  assert.equal(classifyProductRecord({ ...old, contentType: undefined }).product, true);
  assert.equal(classifyProductRecord({ ...old, published: false }).product, false);
  assert.equal(classifyProductRecord({ ...old, contentType: undefined, price: undefined }).product, false);
  assert.match(classifyProductRecord({ ...old, merchant: undefined }).issue!, /Marchand/);
  assert.equal(classifyProductRecord({ ...old, commercialDestinations: 3 }).product, false);
  assert.equal(classifyProductRecord({ ...old, contentType: "guide" }).product, false);
  for (const category of ["guide", "selection", "concours", "test-gratuit", "code-promo"]) assert.equal(classifyProductRecord({ ...old, category }).product, false);
});
test("all records are filtered before pagination, counts update after publication and archive", () => {
  const records = Array.from({ length: 61 }, (_, i) => ({ slug: `prozis-${i}`, merchant: "Prozis", productRecord: true, updated: "2026-01-01", publishedAt: "2026-01-01" }));
  const guide = { ...records[0], slug: "guide", productRecord: false };
  const archived = { ...records[0], slug: "archive", expired: true };
  const fresh = { ...records[0], slug: "nouvelle", publishedAt: "2026-12-11" };
  const all = [...records, guide, archived, fresh];
  const result = activeProductDeals(all).filter(d => merchantKey(d.merchant) === "prozis");
  assert.equal(result.length, 62); assert.equal(result[0].slug, "nouvelle"); assert.equal(result.slice(50).length, 12);
  assert.equal(productMerchantOptions(all)[0].count, 62);
  all[all.length - 1] = { ...fresh, expired: true };
  assert.equal(productMerchantOptions(all)[0].count, 61);
  assert.equal(activeProductDeals([guide, archived]).length, 0);
});
test("merchant options are alphabetic, with normalized counts", () => {
  const deal = { slug: "x", productRecord: true, updated: "2026-12-11" };
  assert.deepEqual(productMerchantOptions([{ ...deal, merchant: "Prozis" }, { ...deal, merchant: "Amazon" }, { ...deal, merchant: " prozis " }]).map(x => [x.label, x.count]), [["Amazon", 1], ["Prozis", 2]]);
});
test("real legacy Prozis offer is included and multi-product selection excluded", () => {
  function read(slug: string) {
    const { data, content } = matter(fs.readFileSync(`content/${slug}.mdx`, "utf8"));
    return classifyProductRecord({ ...data, category: data.category, commercialDestinations: new Set([...content.matchAll(/\/go\/([a-z0-9-]+)/g)].map(x => x[1])).size });
  }
  assert.equal(read("bon-plan-prozis-real-whey-protein-907g-44-99-euros-septembre-2026").product, true);
  assert.equal(read("bon-plan-prozis-selection-nutrition-sport-maison-code-bonsmania-aout-2026").product, false);
});
