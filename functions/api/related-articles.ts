import { resolveRelatedArticles } from "../../src/lib/related-articles";
import { readCurrentRelatedCatalog } from "../_shared/related-catalog";
const validSlug = (slug: string) => /^[a-z0-9-]{3,180}$/.test(slug);
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: {
  "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store, max-age=0", "X-Content-Type-Options": "nosniff",
} });
export async function getRelatedResponse(request: Request, token: string, upstream: typeof fetch = fetch): Promise<Response> {
  const url = new URL(request.url), slug = url.searchParams.get("slug") || "";
  const slots = (url.searchParams.get("slots") || "").split(",").filter(Boolean);
  const excluded = (url.searchParams.get("exclude") || "").split(",").filter(Boolean);
  if (!validSlug(slug) || slots.length > 3 || excluded.length > 12 || [...slots, ...excluded].some(s => !validSlug(s))) return json({ articles: [] }, 400);
  try {
    const catalog = await readCurrentRelatedCatalog(token, upstream);
    const articles = resolveRelatedArticles(catalog, slug, slots, excluded).map(({ slug, title, image, imageAlt, category, price, contest, campaign, productHeading }) => ({ contest, campaign, slug, title, image, imageAlt, category, price, productHeading }));
    return json({ articles });
  } catch {
    // Never reintroduce a stale card when its current status cannot be checked.
    return json({ articles: [] }, 503);
  }
}
export const onRequestGet: PagesFunction<{ GITHUB_TOKEN: string }> = ({ request, env }) => getRelatedResponse(request, env.GITHUB_TOKEN);
