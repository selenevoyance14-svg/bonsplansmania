import { json, isAuthenticated, type AdminEnv } from "./admin/_auth";
import { defaultPicks } from "../../src/lib/beauty-picks";
import { COMMUNITY_PRODUCTS } from "../../src/lib/community-products";
type Env = AdminEnv & { MERCHANT_REPORTS: KVNamespace };
const catalog = new Set(COMMUNITY_PRODUCTS.map((p) => p.slug));
const prefix = "beauty:pick:v1:";
export const onRequest: PagesFunction<Env> = async ({ request, env }) => {
  const store = env.MERCHANT_REPORTS;
  if (!store) return json({}, 503);
  if (request.method === "GET") {
    const picks = new Set(defaultPicks);
    let cursor: string | undefined;
    do {
      const page = await store.list<{ selected: boolean }>({ prefix, cursor });
      for (const key of page.keys) {
        const slug = key.name.slice(prefix.length);
        if (catalog.has(slug) && key.metadata) {
          if (key.metadata.selected) picks.add(slug);
          else picks.delete(slug);
        }
      }
      cursor = page.list_complete ? undefined : page.cursor;
    } while (cursor);
    return json([...picks]);
  }
  if (request.method !== "POST") return json({}, 405);
  if (!(await isAuthenticated(request, env))) return json({}, 401);
  if (
    request.headers.get("origin") !== new URL(request.url).origin ||
    !request.headers.get("content-type")?.startsWith("application/json")
  )
    return json({}, 403);
  const body = await request
    .json<{ slug: string; selected: boolean }>()
    .catch(() => null);
  if (!body || !catalog.has(body.slug) || typeof body.selected !== "boolean")
    return json({}, 400);
  await store.put(prefix + body.slug, String(body.selected), {
    metadata: { selected: body.selected },
  });
  return json({ saved: true });
};
