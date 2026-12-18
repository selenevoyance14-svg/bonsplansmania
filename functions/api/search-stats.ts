import { isAuthenticated, json, type AdminEnv } from "./admin/_auth";
import { dimensions, type Metric } from "../../src/lib/search-metrics";
import { parisDay } from "../../src/lib/deal-archive";
type Env = AdminEnv & { MERCHANT_REPORTS: KVNamespace };
const ttl = 181 * 86400;
export const onRequest: PagesFunction<Env> = async ({ request, env }) => {
  const store = env.MERCHANT_REPORTS;
  if (request.method === "GET") {
    if (!(await isAuthenticated(request, env))) return json({}, 401);
    const rows: Metric[] = [],
      actions: Record<string, string> = {};
    let cursor: string | undefined;
    do {
      const page = await store.list<Metric & { action?: string }>({
        prefix: "search:",
        cursor,
      });
      for (const { metadata: m } of page.keys)
        if (m) {
          if (m.action) actions[m.label] = m.action;
          else rows.push(m);
        }
      cursor = page.list_complete ? undefined : page.cursor;
    } while (cursor);
    return json({ rows, actions });
  }
  if (
    request.method !== "POST" ||
    request.headers.get("Origin") !== new URL(request.url).origin ||
    !request.headers.get("Content-Type")?.startsWith("application/json") ||
    /bot|spider|crawler|headless|curl|wget/i.test(
      request.headers.get("User-Agent") || "",
    ) ||
    Number(request.headers.get("content-length")) > 1024
  )
    return json({}, 403);
  const body = await request
    .json<{
      label: string;
      action?: string;
      click: boolean;
      results: number;
      near: number;
    }>()
    .catch(() => null);
  if (!body || typeof body.label !== "string" || body.label.length > 160)
    return json({}, 400);
  const d = dimensions(body.label);
  if (body.action) {
    if (!(await isAuthenticated(request, env))) return json({}, 401);
    if (!["Traité", "Idée", "Ignoré", "À examiner"].includes(body.action))
      return json({}, 400);
    await store.put("search:action:" + d.label, "1", {
      metadata: { label: d.label, action: body.action },
      expirationTtl: ttl,
    });
    return json({ ok: true });
  }
  if (
    ![body.results, body.near].every(
      (n) => Number.isInteger(n) && n >= 0 && n <= 50000,
    ) ||
    typeof body.click !== "boolean"
  )
    return json({}, 400);
  const day = parisDay(),
    key = "search:" + day + ":" + d.label;
  const { metadata: last } = await store.getWithMetadata<Metric>(key);
  const row: Metric = {
    ...d,
    day,
    volume: (last?.volume || 0) + Number(!body.click),
    clicks: (last?.clicks || 0) + Number(body.click),
    empty: (last?.empty || 0) + Number(!body.click && !body.results),
    results: body.results,
    near: body.near,
  };
  await store.put(key, "1", { metadata: row, expirationTtl: ttl });
  return json({ ok: true });
};
