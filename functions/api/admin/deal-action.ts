import { readRelatedCatalog, RELATED_CATALOG_PATH } from "../../_shared/related-catalog";
import { updateRelatedCatalog } from "../../_shared/related-catalog-update";
import { isAuthenticated, json, sameOrigin, type AdminEnv } from "./_auth";

import { updateArticle, readFrontmatterValue, type DealAction } from "../../_shared/deal-update";
import { reviewDeal } from "../../../src/lib/deal-archive";
import { validEndAction, type EndAction } from "../../../src/lib/offer-closure";
type DealChange = { closure?: EndAction; slug?: string; action?: DealAction; price?: string };
type ActionBody = DealChange & { changes?: DealChange[]; confirmed?: boolean };
type GitHubFile = { sha?: string; content?: string; encoding?: string; message?: string };

const OWNER = "selenevoyance14-svg";
const REPOSITORY = "bonsplansmania";
const BRANCH = "main";
const API_VERSION = "2022-11-28";

function decodeBase64(value: string): string {
  const binary = atob(value.replace(/\n/g, ""));
  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

async function githubRequest(path: string, token: string, init?: RequestInit): Promise<Response> {
  return fetch(`https://api.github.com/repos/${OWNER}/${REPOSITORY}${path}`, {
    ...init,
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "X-GitHub-Api-Version": API_VERSION,
      "User-Agent": "BonsPlansMania-Admin",
      ...init?.headers,
    },
  });
}

async function readArticle(slug: string, token: string, ref: string): Promise<{ source: string; path: string }> {
  const path = `content/${slug}.mdx`;
  const response = await githubRequest(`/contents/${encodeURIComponent(path)}?ref=${ref}`, token);
  const file = await response.json<GitHubFile>();
  if (!response.ok || !file.content) {
    throw new Error(response.status === 404 ? `Article introuvable : ${slug}` : `Lecture impossible : ${slug}`);
  }
  return { source: decodeBase64(file.content), path };
}

async function commitChanges(changes: Array<{ path: string; content: string }>, token: string, expectedParent: string): Promise<string | undefined> {
  const refResponse = await githubRequest(`/git/ref/heads/${BRANCH}`, token);
  const ref = await refResponse.json<{ object?: { sha?: string } }>();
  const parentSha = ref.object?.sha;
  if (!refResponse.ok || !parentSha) throw new Error("Impossible de lire la branche principale.");

  if (parentSha !== expectedParent) throw new Error("Le site vient d’être modifié. Rechargez les fiches avant confirmation.");
  const commitResponse = await githubRequest(`/git/commits/${parentSha}`, token);
  const parentCommit = await commitResponse.json<{ tree?: { sha?: string } }>();
  const baseTree = parentCommit.tree?.sha;
  if (!commitResponse.ok || !baseTree) throw new Error("Impossible de préparer la publication.");

  const tree = await Promise.all(changes.map(async (change) => {
    const blobResponse = await githubRequest("/git/blobs", token, {
      method: "POST",
      body: JSON.stringify({ content: change.content, encoding: "utf-8" }),
    });
    const blob = await blobResponse.json<{ sha?: string }>();
    if (!blobResponse.ok || !blob.sha) throw new Error(`Impossible de préparer ${change.path}.`);
    return { path: change.path, mode: "100644", type: "blob", sha: blob.sha };
  }));

  const treeResponse = await githubRequest("/git/trees", token, {
    method: "POST",
    body: JSON.stringify({ base_tree: baseTree, tree }),
  });
  const newTree = await treeResponse.json<{ sha?: string }>();
  if (!treeResponse.ok || !newTree.sha) throw new Error("Impossible de créer le lot de modifications.");

  const newCommitResponse = await githubRequest("/git/commits", token, {
    method: "POST",
    body: JSON.stringify({
      message: `Publie ${changes.length} modification${changes.length > 1 ? "s" : ""} depuis l’administration`,
      tree: newTree.sha,
      parents: [parentSha],
      committer: { name: "Bons Plans Mania", email: "contact@bonsplansmania.fr" },
    }),
  });
  const newCommit = await newCommitResponse.json<{ sha?: string }>();
  if (!newCommitResponse.ok || !newCommit.sha) throw new Error("Impossible de créer le commit de publication.");

  const updateRefResponse = await githubRequest(`/git/refs/heads/${BRANCH}`, token, {
    method: "PATCH",
    body: JSON.stringify({ sha: newCommit.sha, force: false }),
  });
  if (!updateRefResponse.ok) throw new Error("Le site vient d’être modifié ailleurs. Recharge la page et republie le lot.");
  return newCommit.sha.slice(0, 7);
}

export const onRequestPost: PagesFunction<AdminEnv> = async ({ request, env }) => {
  if (!sameOrigin(request)) return json({ error: "Requête refusée." }, 403);
  if (!await isAuthenticated(request, env)) return json({ error: "Connexion administrateur requise." }, 401);
  if (!env.GITHUB_TOKEN) return json({ error: "La publication GitHub n’est pas configurée." }, 503);

  let body: ActionBody;
  try {
    body = await request.json<ActionBody>();
  } catch {
    return json({ error: "Requête invalide." }, 400);
  }
  if (body.confirmed !== true) return json({ error: "Confirmez la liste exacte des modifications avant publication." }, 400);
  const requestedChanges = body.changes?.length ? body.changes : [body];
  if (requestedChanges.length > 100) return json({ error: "Le lot est limité à 100 modifications." }, 400);
  const normalized = requestedChanges.map((change) => ({
    slug: change.slug?.trim() || "",
    action: change.action,
    closure: change.closure,
    price: change.price?.trim() || "",
  }));
  if (normalized.some((change) => !/^[a-z0-9-]{3,180}$/.test(change.slug) || !change.action || !["update", "raise", "archive", "restore"].includes(change.action))) {
    return json({ error: "Une action ou un article du lot est invalide." }, 400);
  }
  if (new Set(normalized.map((change) => change.slug)).size !== normalized.length) return json({ error: "Un article apparaît plusieurs fois dans le lot." }, 400);
  if (normalized.some((change) => change.price.length > 80)) return json({ error: "Un prix saisi est trop long." }, 400);

  if (normalized.some(c => c.closure !== undefined && (normalized.length !== 1 || c.action !== "archive" || c.price))) {
    return json({error:"Confirme cette fin séparément, sans autre modification."}, 400);
  }
  const reviewSlugs: string[] = [];
  try {
    const headResponse = await githubRequest(`/git/ref/heads/${BRANCH}`, env.GITHUB_TOKEN);
    const head = await headResponse.json<{ object?: { sha?: string } }>();
    if (!headResponse.ok || !head.object?.sha) throw new Error("Branche principale inaccessible.");
    const snapshot = head.object.sha;
    const files = await Promise.all(normalized.map(async (change) => {
      const article = await readArticle(change.slug, env.GITHUB_TOKEN, snapshot);
      if (change.action === "archive") {
        const evidence = {
          expired: readFrontmatterValue(article.source, "expired") === "true",
          endDate: readFrontmatterValue(article.source, "endDate"),
          offerEndConfirmed: readFrontmatterValue(article.source, "offerEndConfirmed") === "true",
          offerEndSource: readFrontmatterValue(article.source, "offerEndSource"),
          offerEndReason: readFrontmatterValue(article.source, "offerEndReason"),
        };
        if (change.closure !== undefined) {
          const field = (name:string) => readFrontmatterValue(article.source,name);
          const hash = await crypto.subtle.digest("SHA-256",new TextEncoder().encode(article.source));
          const endVersion = Array.from(new Uint8Array(hash)).map(b=>b.toString(16).padStart(2,"0")).join("").slice(0,24);
          const item = {...evidence, slug:change.slug,title:field("title") || "",category:field("category") || "",endVersion,
            hasLink:/^https?:\/\//i.test(field("affiliateUrl") || "")};
          if (field("published") === "false" || field("archiveOnly") === "true" || !validEndAction(item,change.closure,new Date())) {
            throw new Error("Fiche modifiée ou fin non confirmée. Recharge la fiche et vérifie la source.");
          }
        }
        // A personal attestation refers to the destination already stored in the article.
        // Never fetch a submitted URL or follow an affiliate link on behalf of the editor.
        if (!change.closure || change.closure.source === "document") {
          if (reviewDeal(evidence).group !== "archive") { reviewSlugs.push(change.slug); throw new Error(`Fin non confirmée ou période encore valide : ${change.slug}. À vérifier.`); }
          try {
            const sourceResponse = await fetch(evidence.offerEndSource!, { method: "HEAD", redirect: "follow", signal: AbortSignal.timeout(10000) });
            if (!sourceResponse.ok) throw new Error("Source inaccessible");
          } catch { reviewSlugs.push(change.slug); throw new Error(`Source inaccessible : ${change.slug}. À vérifier, aucun archivage effectué.`); }
        }
      }
      if (change.action === "raise" && readFrontmatterValue(article.source, "expired") === "true") throw new Error("Utilisez Restaurer pour une fiche archivée.");
      if (change.action === "restore" && readFrontmatterValue(article.source, "expired") !== "true") throw new Error(`Article non archivé : ${change.slug}`);
      return { path: article.path, content: updateArticle(article.source, change.action!, change.price, change.closure) };
    }));
    const relatedCatalog = await readRelatedCatalog(env.GITHUB_TOKEN, snapshot);
    const catalogContent = JSON.stringify(updateRelatedCatalog(relatedCatalog, files));
    const commit = await commitChanges([...files, { path: RELATED_CATALOG_PATH, content: catalogContent }], env.GITHUB_TOKEN, snapshot);
    return json({
      ok: true,
      count: files.length,
      commit,
      message: `${files.length} modification${files.length > 1 ? "s" : ""} publiée${files.length > 1 ? "s" : ""} en un seul envoi. La mise en ligne est lancée.`,
    });
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "La publication GitHub a échoué.", reviewSlugs }, 502);
  }
};
