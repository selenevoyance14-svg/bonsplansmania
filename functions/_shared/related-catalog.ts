import {applyStatus,parseStatus,STATUS_PATH} from "./related-status";
import type { RelatedCatalog } from "../../src/lib/related-articles";
const repository = "https://api.github.com/repos/selenevoyance14-svg/bonsplansmania";
export const RELATED_CATALOG_PATH = "public/related-articles.json";
const snapshots = new Map<string, Promise<RelatedCatalog>>();
function headers(token: string, raw = false): Record<string, string> {
  return { Accept: raw ? "application/vnd.github.raw+json" : "application/vnd.github+json", Authorization: `Bearer ${token}`,
    "X-GitHub-Api-Version": "2022-11-28", "User-Agent": "BonsPlansMania-RelatedArticles", "Cache-Control": "no-cache" };
}
export async function readStatus(token: string, ref: string, request: typeof fetch = fetch, signal = AbortSignal.timeout(8000)) {
  const response = await request(`${repository}/contents/${STATUS_PATH}?ref=${encodeURIComponent(ref)}`, {
    headers: headers(token,true), cache:"no-store", signal
  });
  if(!response.ok)throw new Error("État des articles associés inaccessible.");
  return parseStatus(await response.json());
}
export async function readRelatedCatalog(token: string, ref: string, request: typeof fetch = fetch): Promise<RelatedCatalog> {
  const response = await request(`${repository}/contents/${RELATED_CATALOG_PATH}?ref=${encodeURIComponent(ref)}`, {
    headers: headers(token, true), cache: "no-store", signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error("Catalogue associé inaccessible");
  const catalog = await response.json() as RelatedCatalog;
  if (catalog.version !== 1 || !Array.isArray(catalog.articles)) throw new Error("Catalogue associé invalide");
  return catalog;
}
/** Check main on every request; only immutable commit snapshots are cached. */
export async function readCurrentRelatedCatalog(token: string, request: typeof fetch = fetch): Promise<RelatedCatalog> {
  if (!token) throw new Error("Lecture des articles non configurée");
  const response = await request(`${repository}/git/ref/heads/main`, { headers: headers(token), cache: "no-store", signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error("État courant inaccessible");
  const head = await response.json() as { object?: { sha?: string } };
  const sha = head.object?.sha;
  if (!sha || !/^[a-f0-9]{40}$/.test(sha)) throw new Error("État courant invalide");
  if (!snapshots.has(sha)) {
    snapshots.clear();
    const pending = Promise.all([readRelatedCatalog(token,sha,request),readStatus(token,sha,request)])
      .then(([catalog,status])=>applyStatus(catalog,status))
      .catch(error => { snapshots.delete(sha); throw error; });
    snapshots.set(sha, pending);
  }
  return snapshots.get(sha)!;
}
