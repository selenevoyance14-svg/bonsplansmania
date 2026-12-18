import test from "node:test";
import assert from "node:assert/strict";
import { searchArticles, interpret } from "../src/lib/article-search";
import { allowed } from "../src/app/recherche/measure";
import { dimensions, summarize } from "../src/lib/search-metrics";
import { onRequest } from "../functions/api/search-stats";
import { createSessionCookie } from "../functions/api/admin/_auth";
import { parisDay } from "../src/lib/deal-archive";
const row = {
  slug: "a",
  title: "Cadeau enfant LEGO 76450",
  category: "bon-plan",
  tags: [],
  description: "Économie de 5 €",
  price: "20 €",
};
test("plafonds, centimes, intervalles et modèles", () => {
  for (const q of [
    "20e max",
    "20 euros maximum",
    "jusqu’à 20 €",
    "budget 20 euros",
    "entre 10 et 20 €",
    "de 20 à 40 €",
  ])
    assert.equal(searchArticles([row], "cadeau enfant " + q).length, 1, q);
  for (const q of [
    "sous les 20 €",
    "moins de 20 €",
    "LEGO 7645",
    "moins de 19,99 €",
  ])
    assert.equal(searchArticles([row], q).length, 0, q);
  assert.equal(
    searchArticles([{ ...row, price: undefined }], "sous 10 €").length,
    0,
  );
  assert.equal(
    searchArticles(
      [{ ...row, off: 30 }],
      "LEGO avec une réduction supérieure à 30 %",
    ).length,
    0,
  );
  assert.equal(
    searchArticles(
      [{ ...row, off: 31 }],
      "LEGO avec une réduction supérieure à 30 %",
    ).length,
    1,
  );
  assert.equal(searchArticles(Array(80).fill(row), "lego").length, 80);
});
test("équivalences et exclusions", () => {
  for (const [a, b] of [
    ["Prozis", "Prozzis"],
    ["test poussette", "Je veux tester une poussette"],
    ["Concours sans achat", "concours sans obligation d’achat"],
    ["Loccitane", "L’Occitane"],
    ["Bityfull Box", "Biotyfull box"],
    ["air fryer", "friteuse sans huile"],
    ["pousettes", "poussettes"],
  ])
    assert.deepEqual(interpret(a), interpret(b));
  for (const o of [
    { expired: true },
    { archiveOnly: true },
    { endDate: "2020-12-01" },
    { available: false },
  ])
    assert.equal(searchArticles([{ ...row, ...o }], "lego").length, 0);
  assert.equal(
    searchArticles([{ ...row, category: "concours" }], "concours sans achat")
      .length,
    0,
  );
  assert.equal(
    searchArticles(
      [{ ...row, title: "Box beauté" }],
      "box beauté sans abonnement",
    ).length,
    0,
  );
});
test("aucun enregistrement par défaut ou après refus", () => {
  let count = 0;
  allowed({}, () => count++);
  allowed(
    { dataLayer: [["consent", "update", { analytics_storage: "denied" }]] },
    () => count++,
  );
  assert.equal(count, 0);
  allowed(
    { dataLayer: [["consent", "update", { analytics_storage: "granted" }]] },
    () => count++,
  );
  assert.equal(count, 1);
  assert.equal(
    dimensions("Clarins Alice 0623456789 test@example.org").label.includes(
      "alice",
    ),
    false,
  );
});
test("cockpit protégé, recherches et clics agrégés", async () => {
  const mem = new Map();
  const env: any = {
    ADMIN_SESSION_SECRET: "test-only",
    MERCHANT_REPORTS: {
      getWithMetadata: async (k: string) => ({ metadata: mem.get(k) }),
      put: async (k: string, v: string, o: any) => mem.set(k, o.metadata),
      list: async () => ({
        keys: [...mem.values()].map((metadata) => ({ metadata })),
        list_complete: true,
      }),
    },
  };
  const send = (cookie = "", payload?: unknown) =>
    onRequest({
      env,
      request: new Request("https://site.test/api/search-stats", {
        headers: {
          cookie,
          origin: "https://site.test",
          "content-type": "application/json",
        },
        method: payload ? "POST" : "GET",
        body: JSON.stringify(payload),
      }),
    } as any) as Promise<Response>;
  assert.equal((await send()).status, 401);
  const cookie = await createSessionCookie(env);
  for (const click of [false, false, true])
    assert.equal(
      (await send("", { label: "Dyson max 250 €", click, results: 0, near: 2 }))
        .status,
      200,
    );
  assert.equal(
    (await send("", { label: "Dyson", action: "Idée" })).status,
    401,
  );
  await send(cookie, { label: "Dyson", action: "Idée" });
  const { rows, actions } = await (await send(cookie)).json();
  assert.equal(actions.dyson, "Idée");
  const stats = summarize(rows, parisDay());
  assert.equal(stats.total, 2);
  assert.equal(stats.top[0].clicks, 1);
  assert.equal(stats.top[0].reason, "Budget peu couvert");
});
