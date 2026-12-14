import { isAuthenticated, json, sameOrigin, type AdminEnv } from "./_auth";
import mapping from "../../data/affiliate-mapping.json";
import { dailyDestination } from "../../lib/daily-destination";
import { inspectPage } from "../../lib/merchant-reading";

const catalogue: Record<string, { url: string }> = mapping;

export async function handleMerchantCheck(request: Request, env: AdminEnv, fetcher: typeof fetch = fetch) {
  if (!sameOrigin(request)) return json({ error: "Origine non autorisée." }, 403);
  if (!await isAuthenticated(request, env)) return json({ error: "Connexion administrateur requise." }, 401);
  if (!request.headers.get("Content-Type")?.startsWith("application/json")) return json({ error: "Format invalide." }, 415);
  const data = await request.json().catch(() => null) as { slug?: unknown } | null;
  const slug = data?.slug;
  if (!data || Object.keys(data).length !== 1 || typeof slug !== "string" || !/^[a-z0-9-]{1,250}$/.test(slug)
    || !Object.prototype.hasOwnProperty.call(catalogue, slug)) return json({ error: "Fiche inconnue." }, 400);
  const reading = await inspectPage(dailyDestination(slug, catalogue[slug].url)?.href ?? catalogue[slug].url, fetcher);
  return json({ ...reading, checkedAt: new Date().toISOString() }, 200, { "Cache-Control": "private, no-store" });
}

export const onRequestPost = ({ request, env }: { request: Request; env: AdminEnv }) => handleMerchantCheck(request, env);
