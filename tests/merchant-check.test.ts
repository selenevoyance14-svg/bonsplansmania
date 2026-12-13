import { test } from "node:test";
import assert from "node:assert/strict";
import { priceCents, outsideAmazon, difference, versionOf, stateOf, type CheckRecord } from "../src/lib/merchant-check";
import { handleMerchantCheck } from "../functions/api/admin/merchant-check";
import { createSessionCookie } from "../functions/api/admin/_auth";
import { parseProduct, inspectPage } from "../functions/lib/merchant-reading";
import { merchantDestination } from "../functions/lib/merchant-destination";
import catalogue from "../functions/data/affiliate-mapping.json";

const date = new Date("2026-12-13T10:00:00Z");
const base = { slug: "article", merchant: "Carrefour", price: "14,99 €", updated: "2026-12-12" };
const saved: CheckRecord = { method: "manual", checkedAt: date.toISOString(), priceCents: 1499, stock: "in", version: versionOf(base), message: "" };
const offer = { "@type": "Offer", price: "14,99", priceCurrency: "EUR", availability: "https://schema.org/InStock" };
const html = (offers: unknown) => '<script type="application/ld+json">' + JSON.stringify({ "@graph": [{ "@type": "Product", name: "Mixeur", offers }] }) + "</script>";
const merchant = "https://www.carrefour.fr/p/produit";

test("exclude Amazon by seller or ASIN, not by product name", () => {
  for (const merchant of ["Amazon", "Amazon Seconde main", "AMAZON Marketplace"]) assert.equal(outsideAmazon({ ...base, merchant }), false);
  assert.equal(outsideAmazon({ ...base, amazonAsin: "EXAMPLE123" }), false);
  assert.equal(outsideAmazon({ ...base, slug: "carrefour-amazon-echo" }), true);
});

test("parse a single unambiguous EUR amount, compare cents", () => {
  assert.equal(priceCents("1 234,50 €"), 123450);
  assert.equal(priceCents("19.9"), 1990);
  assert.equal(priceCents(1.05), 105);
  for (const raw of ["12 € au lieu de 15 €", "dès 15", "15 $", "14,333", "0", "1 5", "-1", Infinity]) assert.equal(priceCents(raw), undefined);
  assert.equal(difference(base, { ...saved, priceCents: 1498 }), -1);
});

test("one product, one offer, explicit stock and EUR currency only", () => {
  const reading = parseProduct(html([offer]), date);
  assert.equal(reading.priceCents, 1499);
  assert.equal(reading.stock, "in");
  assert.equal(parseProduct(html({ ...offer, availability: "OutOfStock" }), date).stock, "out");
  assert.equal(parseProduct(html({ ...offer, availability: "PreOrder" }), date).stock, "unknown");
  for (const value of [[offer, offer], { ...offer, priceCurrency: "USD" }, { ...offer, priceValidUntil: "2026-12-01" },
    { ...offer, validFrom: "2027-01-01" }, { ...offer, "@type": "AggregateOffer" }]) {
    assert.equal(parseProduct(html(value), date).priceCents, undefined);
  }
  assert.equal(parseProduct(html(offer) + html(offer), date).priceCents, undefined);
  assert.equal(parseProduct("<html>Produit 15 € en stock</html>", date).priceCents, undefined);
});

test("multi-seller context is separate from any single reading", () => {
  const result = parseProduct(html({ "@type": "AggregateOffer", offers: [
    { ...offer, seller: { name: "Drive" } }, { ...offer, seller: { name: "Livraison" }, price: 22.50 }
  ] }), date);
  assert.match(result.message, /Drive · 14,99 €.*Livraison · 22,50 €/);
  assert.equal(result.priceCents, undefined);
  assert.equal(result.stock, "unknown");
});

test("only recent manual price and stock checks confirm a matching offer", () => {
  const state = (patch: Partial<CheckRecord>) => stateOf(base, { ...saved, ...patch }, date.getTime());
  assert.equal(state({}), "confirmed");
  assert.equal(state({ method: "page" }), "read");
  assert.equal(state({ stock: "unknown" }), "manual");
  assert.equal(state({ priceCents: 1500 }), "changed");
  assert.equal(state({ stock: "out", priceCents: 1500 }), "out");
  assert.equal(stateOf(base, saved, date.getTime() + 86400000), "todo");
  assert.equal(stateOf({ ...base, price: "20 €" }, saved, date.getTime()), "todo");
  assert.equal(stateOf({ ...base, destinationId: "new" }, saved, date.getTime()), "todo");
  const ended = { ...base, endDate: "2026-12-01" };
  assert.equal(stateOf(ended, { ...saved, version: versionOf(ended) }, date.getTime()), "manual");
});

test("resolve mapped product without hitting affiliate tracking, preserve the seller", async () => {
  const url = "https://www.awin1.com/click?ued=" + encodeURIComponent(merchant + "?utm_source=test&offerId=12");
  assert.equal(merchantDestination(url)?.href, merchant + "?offerId=12");
  for (const value of ["https://prozis.com/abc", "https://www.amazon.fr/dp/EXAMPLE", "http://www.carrefour.fr/p", "https://www.carrefour.fr/"]) {
    assert.equal(merchantDestination(value), undefined);
  }
  let calls = 0;
  const reading = await inspectPage(url, async (input, init) => {
    calls++;
    assert.equal(String(input), merchant + "?offerId=12");
    assert.equal(init?.redirect, "manual");
    assert.equal(init?.credentials, "omit");
    return new Response(html(offer), { headers: { "content-type": "text/html" } });
  });
  assert.equal(calls, 1);
  assert.equal(reading.priceCents, 1499);
});

test("no stock or price conclusion on network failure, excessive size or redirection", async () => {
  for (const reply of [() => Response.redirect("https://www.darty.com/other"), () => Response.redirect(merchant + "-new"),
    () => new Response("", { status: 403 }), () => new Response("", { status: 404 }),
    () => new Response(html(offer) + " ".repeat(2500001), { headers: { "content-type": "text/html" } }),
    () => { throw new Error("offline"); }]) {
    let count = 0;
    const result = await inspectPage(merchant, async () => { count++; return reply(); });
    assert.equal(count, 1);
    assert.equal(result.stock, "unknown");
    assert.equal(result.priceCents, undefined);
  }
});

test("admin only, same origin, no client-provided destination or arbitrary slug", async () => {
  const env = { ADMIN_PASSWORD: "test", ADMIN_SESSION_SECRET: "fixture", GITHUB_TOKEN: "" };
  const cookie = (await createSessionCookie(env)).split(";")[0];
  const slug = Object.entries(catalogue).find(([, v]) => merchantDestination(v.url))![0];
  const origin = "https://bonsplansmania.fr";
  const request = (body: object, session = cookie, site = origin) => new Request(origin + "/api/admin/merchant-check", {
    method: "POST", headers: { origin: site, cookie: session, "content-type": "application/json" }, body: JSON.stringify(body),
  });
  let calls = 0;
  const check = (r: Request) => handleMerchantCheck(r, env, async () => {
    calls++;
    return new Response(html(offer), { headers: { "content-type": "text/html" } });
  });
  assert.equal((await check(request({ slug }, ""))).status, 401);
  assert.equal((await check(request({ slug }, cookie, "https://example.org"))).status, 403);
  assert.equal((await check(request({ slug, url: merchant }))).status, 400);
  assert.equal((await check(request({ slug: "unknown-test-slug" }))).status, 400);
  assert.equal(calls, 0);
  const response = await check(request({ slug }));
  assert.equal(response.status, 200);
  assert.match(response.headers.get("cache-control")!, /no-store/);
  assert.equal((await response.json()).priceCents, 1499);
  assert.equal(calls, 1);
});
