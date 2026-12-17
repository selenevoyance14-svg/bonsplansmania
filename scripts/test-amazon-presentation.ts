import assert from "node:assert/strict";
import {getAllPublishedArticles,isEffectivelyExpired} from "../src/lib/articles";
import {cardFields} from "../src/lib/card-fields";
import {multipleChoices} from "../src/lib/article-commerce";
const articles=getAllPublishedArticles();
let total=0, withoutId=0;
for(const a of articles){
  const m=a.meta, h=m.amazonHeading;
  if (!h) continue;
  assert.ok(!isEffectivelyExpired(m) && !m.guide && !multipleChoices(a.content),m.slug);
  assert.equal(m.category,"bon-plan");
  assert.ok(h.title.trim() && !/€|\bASIN\b|\bB0[A-Z0-9]{8}\b/i.test(h.title),m.slug);
  assert.deepEqual(cardFields(a).productHeading,{...h,merchant:"Amazon"});
  if(m.amazonAsin) assert.ok(!JSON.stringify(h).includes(m.amazonAsin),m.slug);
  else withoutId++;
  total++;
}
assert.ok(total>0);
console.log({total,withoutId});
const others=articles.filter(a=>a.meta.productHeading && !a.meta.amazonHeading);
const shops=new Set<string>();
for(const a of others){
  const m=a.meta,h=m.productHeading!;
  assert.ok(!m.guide && !m.amazonAsin && !isEffectivelyExpired(m),m.slug);
  assert.ok(h.title.trim() && h.merchant && h.merchant!=="Amazon",m.slug);
  assert.deepEqual(cardFields(a).productHeading,h);
  shops.add(h.merchant);
}
for(const shop of ["Darty","Carrefour","Greenweez","Cdiscount"]) assert.ok(shops.has(shop),shop);
console.log({others:others.length,shops:shops.size});
