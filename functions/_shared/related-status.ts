import type { RelatedArticle, RelatedCatalog } from "../../src/lib/related-articles";
import { readFrontmatterValue } from "./deal-update";

// Only the lifecycle fields of edited articles travel with a cockpit commit.
// The full cards and their sanitized prices are still generated during the site build.
export const STATUS_PATH = "data/cockpit-related-status.json";
type Status = Pick<RelatedArticle, "published" | "expired" | "archiveOnly" | "updated" | "endDate">;
export type StatusFile = { version: 1; changes: Record<string, Status> };

export function parseStatus(value: unknown): StatusFile {
  const file = value as StatusFile;
  if (file?.version !== 1 || !file.changes || typeof file.changes !== "object" || Array.isArray(file.changes) ||
    !Object.entries(file.changes).every(([slug, change]) =>
      /^[a-z0-9-]{3,180}$/.test(slug) && change && typeof change.published === "boolean" &&
      typeof change.expired === "boolean" && typeof change.archiveOnly === "boolean" &&
      (change.updated === undefined || typeof change.updated === "string") &&
      (change.endDate === undefined || typeof change.endDate === "string"))) {
    throw new Error("État des articles associés invalide.");
  }
  return file;
}

export function amendStatus(state: StatusFile, changes: Array<{path: string; content: string}>): StatusFile {
  const result = {...state.changes};
  for (const {path,content} of changes) {
    const slug = path.slice("content/".length,-4);
    const field = (key:string) => readFrontmatterValue(content,key);
    result[slug] = {published: field("published") !== "false", expired: field("expired") === "true",
      archiveOnly: field("archiveOnly") === "true", updated: field("updated"), endDate: field("endDate")};
  }
  return {version:1,changes:result};
}

export function applyStatus(catalog: RelatedCatalog, state: StatusFile): RelatedCatalog {
  return {version:1,articles:catalog.articles.map(article => {
    const row = state.changes[article.slug];
    if (!Object.hasOwn(state.changes, article.slug)) return article;
    return {...article, published:article.published && row.published, archiveOnly:article.archiveOnly || row.archiveOnly,
      expired:row.expired,updated:row.updated,endDate:row.endDate};
  })};
}
