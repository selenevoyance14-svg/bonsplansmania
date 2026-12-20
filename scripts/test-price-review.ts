import assert from "node:assert/strict";
import { readPriceReview, priceState, reviewMessage } from "../src/lib/price-review";

const review = readPriceReview({ checked:"2026-12-20", status:"confirmed", note:"Conditions du Club" });
assert.ok(review);
const start = Date.parse("2026-12-20T00:00:00+01:00");
const hour = 3600000;
assert.equal(readPriceReview({ ...review, checked:"2026-02-30" }), undefined);
assert.equal(readPriceReview({ ...review, checked:undefined, updated:"2026-12-20" }), undefined);
assert.equal(priceState(review,"Carrefour",start-1).current,false);
assert.equal(reviewMessage(review,"Carrefour",start+48*hour-1),"");
assert.match(reviewMessage(review,"Carrefour",start+48*hour),/20\/12\/2026/);
assert.equal(priceState(review,"Glowria",start).due,start+72*hour);
assert.equal(priceState(review,"Glowria",start+24*hour,"2026-12-20").current,false);
const pending = { ...review, status:"pending" as const };
assert.equal(priceState(pending,"Glowria",start).current,false);
assert.match(reviewMessage(pending,"Glowria",start),/reconfirmer/);
