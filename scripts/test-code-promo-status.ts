import assert from "node:assert/strict";
import { CODE_PROMO_OFFERS, type CodePromoOffer } from "../src/lib/code-promo-offers";
import { isCodePromoOfferActive } from "../src/lib/code-promo-status";

const ali = CODE_PROMO_OFFERS.filter((offer) => offer.brandSlug === "aliexpress" && offer.code?.startsWith("12CSFR"));
assert.equal(ali.length, 7);
for (const offer of ali) {
  assert.equal(isCodePromoOfferActive(offer, new Date("2026-12-06T23:59:59+01:00")), false);
  assert.equal(isCodePromoOfferActive(offer, new Date("2026-12-07T00:00:00+01:00")), true);
  assert.equal(isCodePromoOfferActive(offer, new Date("2026-12-13T23:59:59+01:00")), true);
  assert.equal(isCodePromoOfferActive(offer, new Date("2026-12-14T00:00:00+01:00")), false);
}
const dated: CodePromoOffer = { id: "date-test", brandSlug: "carrefour", type: "code", value: "10 €", title: "Test", starts: "2026-12-06", expires: "2026-12-06" };
assert.equal(isCodePromoOfferActive(dated, new Date("2026-12-05T23:00:00Z")), true);
assert.equal(isCodePromoOfferActive(dated, new Date("2026-12-06T22:59:59.999Z")), true);
assert.equal(isCodePromoOfferActive(dated, new Date("2026-12-06T23:00:00Z")), false);
const summer = { ...dated, starts: "2026-06-01", expires: "2026-06-01" };
assert.equal(isCodePromoOfferActive(summer, new Date("2026-06-01T21:59:59Z")), true);
assert.equal(isCodePromoOfferActive(summer, new Date("2026-06-01T22:00:00Z")), false);
console.log("33 contrôles de dates Paris : OK");
