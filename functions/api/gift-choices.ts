import { json, isAuthenticated, type AdminEnv } from "./admin/_auth";
import {
  editorialChoices,
  type GiftChoice,
} from "../../src/lib/gift-relevance";

const prefix = "gift:editor:v1:";
type Env = AdminEnv & { MERCHANT_REPORTS: KVNamespace };
export const onRequest: PagesFunction<Env> = async ({ request, env }) => {
  const store = env.MERCHANT_REPORTS;
  if (!store) return json({}, 503);
  if (request.method === "GET") {
    const choices: Record<string, GiftChoice> = Object.create(null);
    let cursor: string | undefined;
    do {
      const page = await store.list<{ choice: GiftChoice }>({ prefix, cursor });
      for (const k of page.keys)
        if (k.metadata)
          choices[k.name.slice(prefix.length)] = k.metadata.choice;
      cursor = page.list_complete ? undefined : page.cursor;
    } while (cursor);
    return json(choices);
  }
  if (request.method !== "POST") return json({}, 405);
  if (!(await isAuthenticated(request, env))) return json({}, 401);
  if (
    request.headers.get("origin") !== new URL(request.url).origin ||
    !request.headers.get("content-type")?.startsWith("application/json")
  )
    return json({}, 403);
  const body = await request
    .json<{ id: string; choice: GiftChoice }>()
    .catch(() => null);
  if (
    !body ||
    typeof body.id !== "string" ||
    !/^[a-z0-9][a-z0-9_-]{0,350}$/i.test(body.id) ||
    !editorialChoices.includes(body.choice)
  )
    return json({}, 400);
  const key = prefix + body.id;
  if (body.choice === "auto") await store.delete(key);
  else await store.put(key, body.choice, { metadata: { choice: body.choice } });
  return json({ saved: true });
};
