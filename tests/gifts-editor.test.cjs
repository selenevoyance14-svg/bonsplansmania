const test = require("node:test");
const assert = require("node:assert/strict");
const { emptyProfile, recommend } = require("../src/lib/gift-engine");
const { onRequest } = require("../functions/api/gift-choices");
const { createSessionCookie } = require("../functions/api/admin/_auth");
const now = Date.parse("2026-12-18T12:00Z");
const gift = {
  id: "a",
  price: 10,
  checked: "2026-12-18",
  title: "Thé de Noël",
  brand: "Kusmi Tea",
  merchant: "Kusmi Tea",
  interests: ["Gourmandises"],
  audiences: [],
  occasions: [],
  minAge: null,
};
test("Les consommables ne deviennent pas des cadeaux par une simple mention dans le texte", () => {
  for (const title of [
    "Oméga-3",
    "Vitamines",
    "Protéines",
    "Déodorant",
    "Dentifrice",
    "Lessive",
    "Couches",
    "Gel lavant",
    "Riz",
    "Adaptateur",
    "Thermomètre",
    "Pièces détachées",
    "Recharges",
  ]) {
    const g = { ...gift, brand: "Autre", title, description: "Cadeau de Noël" };
    assert.equal(recommend([g], emptyProfile, now).length, 0, title);
    assert.equal(
      recommend([g], { ...emptyProfile, allowPractical: true }, now).length,
      1,
    );
  }
});
test("Une décision ne contourne ni le budget, ni la date, ni une exclusion", () => {
  const favorite = { ...gift, choice: "favorite" };
  assert.equal(
    recommend([favorite], { ...emptyProfile, budget: "9.99" }, now).length,
    0,
  );
  assert.equal(
    recommend([{ ...favorite, checked: "2025-01-01" }], emptyProfile, now)
      .length,
    0,
  );
  assert.equal(
    recommend(
      [{ ...favorite, choice: "exclude" }],
      { ...emptyProfile, allowPractical: true },
      now,
    ).length,
    0,
  );
  assert.equal(
    recommend([{ ...gift, title: "Coffret de chocolats" }], emptyProfile, now)
      .length,
    1,
  );
});
test("Classement authentifié, persistant et réversible par produit", async () => {
  const mem = new Map();
  const env = {
    ADMIN_SESSION_SECRET: crypto.randomUUID(),
    MERCHANT_REPORTS: {
      put: async (k, v, o) => mem.set(k, { name: k, ...o }),
      delete: async (k) => mem.delete(k),
      list: async () => ({ keys: [...mem.values()], list_complete: true }),
    },
  };
  const origin = "https://example.test",
    url = origin + "/api/gift-choices";
  const cookie = (await createSessionCookie(env)).split(";")[0];
  const send = (choice, auth = cookie) =>
    onRequest({
      env,
      request: new Request(url, {
        method: "POST",
        headers: { origin, cookie: auth, "Content-Type": "application/json" },
        body: JSON.stringify({ id: "a", choice }),
      }),
    });
  assert.equal((await send("exclude", "")).status, 401);
  assert.equal((await send("anything")).status, 400);
  for (const choice of ["favorite", "suitable", "exclude", "auto"]) {
    assert.equal((await send(choice)).status, 200);
    assert.deepEqual(
      await (await onRequest({ env, request: new Request(url) })).json(),
      choice === "auto" ? {} : { a: choice },
    );
  }
});
