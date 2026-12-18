import { catalog } from "../../src/lib/promo-catalog";
import { update, type Changes, type Updates } from "../../src/lib/promo-rules";
import { isCodePromoOfferActive } from "../../src/lib/code-promo-status";
import { json, isAuthenticated, type AdminEnv } from "./admin/_auth";

type Env = AdminEnv & { MERCHANT_REPORTS: KVNamespace };
const config = "promo:v1:rules";
const prefix = "promo:v1:events:";
const events = ["yes", "no", "copy", "click"];
const validDate = (s: string) =>
  /^\d{4}-\d\d-\d\d$/.test(s) &&
  Number.isFinite(Date.parse(s)) &&
  new Date(s).toISOString().startsWith(s);
export const onRequest: PagesFunction<Env> = async ({ request: r, env }) => {
  const kv = env.MERCHANT_REPORTS;
  if (!kv) return json({ error: "Stockage non configuré" }, 503);
  const now = new Date(),
    admin = new URL(r.url).searchParams.has("admin");
  if (admin && !(await isAuthenticated(r, env))) return json({}, 401);
  const data = (await kv.get<{ changes: Updates; version: string }>(
    config,
    "json",
  )) || { changes: {}, version: "" };
  if (r.method === "GET") {
    if (!admin) return json(data);
    const totals: Record<string, Record<string, number>> = {};
    let cursor: string | undefined;
    do {
      const res = await kv.list<{ key: string; event: string }>({
        prefix,
        cursor,
      });
      for (const { metadata: m } of res.keys)
        if (m && events.includes(m.event)) {
          const row = (totals[m.key] ??= {});
          row[m.event] = (row[m.event] || 0) + 1;
        }
      cursor = res.list_complete ? undefined : res.cursor;
    } while (cursor);
    return json({ ...data, totals, catalog });
  }
  if (
    r.method !== "POST" ||
    r.headers.get("Origin") !== new URL(r.url).origin ||
    !r.headers.get("content-type")?.startsWith("application/json")
  )
    return json({}, 403);
  const raw = await r.text();
  if (raw.length > 7000) return json({}, 413);
  const body = await Promise.resolve()
    .then(() => JSON.parse(raw))
    .catch(() => null);
  const base = catalog.find((x) => x.key === body?.key);
  if (!base) return json({}, 400);
  const key = base.key,
    deal = update(base, data.changes[key]);
  if (admin) {
    if (body.version !== data.version) return json({}, 409);
    const c: Changes = { ...data.changes[key] };
    if (body.action === "archive") {
      c.archived = true;
      c.priority = 0;
    } else if (body.action === "save") {
      const v = body.fields;
      if (
        !v ||
        typeof v.title !== "string" ||
        !v.title.trim() ||
        typeof v.value !== "string" ||
        !v.value.trim() ||
        ![v.title, v.conditions, v.code, v.value, v.category].every(
          (x) => typeof x === "string" && x.length <= 4000,
        ) ||
        !["tested", "merchant", "review"].includes(v.verification) ||
        !Number.isInteger(v.priority) ||
        v.priority < 0 ||
        v.priority > 3 ||
        (v.minimum !== null &&
          (!Number.isSafeInteger(v.minimum) || v.minimum < 0)) ||
        (v.expires !== deal.expires &&
          (!validDate(String(v.expires)) ||
            v.expires < (deal.starts || "").slice(0, 10))) ||
        (v.verification === "tested" && !v.code)
      )
        return json({}, 400);
      const changed = [
        "title",
        "value",
        "code",
        "conditions",
        "minimum",
        "expires",
      ].some(
        (k) =>
          (v[k] ?? "") !==
          ((deal as unknown as Record<string, unknown>)[k] ?? ""),
      );
      if (
        (changed || v.verification !== deal.verification) &&
        v.verification !== "review" &&
        !body.confirmed
      )
        return json({}, 422);
      Object.assign(c, {
        title: v.title,
        conditions: v.conditions,
        value: v.value,
        code: v.code,
        category: v.category,
        priority: v.priority,
        verification: v.verification,
      });
      if (v.minimum != null) c.minimum = v.minimum;
      else if (deal.minimum != null) return json({}, 400);
      if (v.expires) c.expires = v.expires;
      if (body.confirmed) c.checked = now.toISOString();
      if (v.verification === "review") delete c.checked;
      if (v.priority)
        for (const other of catalog)
          if (
            other.key !== key &&
            update(other, data.changes[other.key]).priority === v.priority
          )
            data.changes[other.key] = {
              ...data.changes[other.key],
              priority: 0,
            };
    } else return json({}, 400);
    data.changes[key] = c;
    data.version = crypto.randomUUID();
    await kv.put(config, JSON.stringify(data));
    return json(data);
  }
  const event = body.event;
  if (!events.includes(event) || !isCodePromoOfferActive(deal, now))
    return json({}, 400);
  const report = event === "yes" || event === "no";
  if (!report && body.consent !== true) return json({}, 403);
  const ip = r.headers.get("CF-Connecting-IP");
  if (!ip || !env.ADMIN_SESSION_SECRET) return json({}, 503);
  const salt = now.toISOString().slice(0, 10);
  const hash = Array.from(
    new Uint8Array(
      await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(
          env.ADMIN_SESSION_SECRET + ":promo:" + salt + ":" + ip,
        ),
      ),
    ),
    (x) => x.toString(16).padStart(2, "0"),
  ).join("");
  const group =
    prefix + salt + ":" + hash + ":" + (report ? "vote" : event) + ":";
  const id = group + key;
  if (
    (await kv.get(id)) ||
    (await kv.list({ prefix: group, limit: report ? 10 : 60 })).keys.length >=
      (report ? 10 : 60)
  )
    return json({}, 429);
  await kv.put(id, "1", {
    expirationTtl: 30 * 86400,
    metadata: { key, event },
  });
  return json({ ok: true });
};
