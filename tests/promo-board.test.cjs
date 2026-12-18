// node --import tsx --test tests/promo-board.test.cjs
const test = require("node:test");
const assert = require("node:assert/strict");
const { catalog } = require("../src/lib/promo-catalog");
const { estimate, update, status } = require("../src/lib/promo-rules");
const { onRequest } = require("../functions/api/promo");
const { createSessionCookie } = require("../functions/api/admin/_auth");
const sample = catalog.find((x) => x.id === "xmas15-decembre-2026");
test("Montant éligible et dates Paris", () => {
  assert.equal(estimate(sample, 8999), undefined);
  assert.deepEqual(estimate(sample, 9000), [1350, 7650]);
  assert.equal(
    estimate(update(sample, { value: "autre remise" }), 9000),
    undefined,
  );
  assert.equal(estimate({ ...sample, minimum: undefined }, 9000), undefined);
  assert.equal(
    status(sample, new Date("2026-12-25T22:59:59Z")),
    "Offre communiquée par le marchand",
  );
  assert.equal(
    status(sample, new Date("2026-12-25T23:00:00Z")),
    "Offre expirée",
  );
  assert.equal(
    status(
      { ...sample, expires: "2026-12-25T12:00:00+01:00" },
      new Date("2026-12-25T11:00:01Z"),
    ),
    "Offre expirée",
  );
  assert.equal(
    status(
      { ...sample, verification: "tested", checked: undefined },
      new Date("2026-12-18"),
    ),
    "Code à reconfirmer",
  );
});
test("Signalement isolé, consentement, session et édition", async () => {
  const mem = new Map();
  const env = {
    ADMIN_SESSION_SECRET: crypto.randomUUID(),
    MERCHANT_REPORTS: {
      get: async (k, t) =>
        t === "json"
          ? JSON.parse(mem.get(k)?.value || "null")
          : mem.get(k)?.value,
      put: async (k, value, o) => mem.set(k, { name: k, value, ...o }),
      list: async ({ prefix }) => ({
        keys: [...mem.values()].filter((v) => v.name.startsWith(prefix)),
        list_complete: true,
      }),
    },
  };
  const cookie = (await createSessionCookie(env)).split(";")[0];
  const base = catalog.find((x) => x.id === "prozis-bonsmania-10");
  const call = (admin, data, auth = false) =>
    onRequest({
      env,
      request: new Request(
        "https://localhost/api/promo" + (admin ? "?admin=1" : ""),
        {
          headers: {
            "content-type": "application/json",
            "CF-Connecting-IP": "127.0.0.1",
            Origin: "https://localhost",
            Cookie: auth ? cookie : "",
          },
          method: data ? "POST" : "GET",
          body: data ? JSON.stringify({ ...data, key: base.key }) : undefined,
        },
      ),
    });
  assert.equal((await call(true)).status, 401);
  assert.equal((await call(false, { event: "copy" })).status, 403);
  assert.equal(
    (await call(false, { event: "copy", consent: true })).status,
    200,
  );
  assert.equal((await call(false, { event: "no" })).status, 200);
  assert.equal((await call(false, { event: "yes" })).status, 429);
  const { totals, changes } = await (await call(true, null, true)).json();
  assert.deepEqual(totals[base.key], { no: 1, copy: 1 });
  assert.deepEqual(changes, {});
  const fields = { ...base, minimum: null, verification: "tested" };
  assert.equal(
    (await call(true, { action: "save", fields, version: "" }, true)).status,
    422,
  );
  const saved = await (
    await call(
      true,
      { action: "save", fields, version: "", confirmed: true },
      true,
    )
  ).json();
  assert.equal(saved.changes[base.key].verification, "tested");
  assert.equal(
    (await call(true, { action: "archive", version: "" }, true)).status,
    409,
  );
  assert.equal(
    (await call(true, { action: "archive", version: saved.version }, true))
      .status,
    200,
  );
  assert.equal(
    (await (await call(false)).json()).changes[base.key].archived,
    true,
  );
  assert.equal(
    (await call(false, { event: "click", consent: true })).status,
    400,
  );
});
