import type { RelatedCatalog } from "../../src/lib/related-articles";
import { readFrontmatterValue } from "./deal-update";
/** Patch lifecycle metadata atomically. Titles/prices keep the normal build sanitization. */
export function updateRelatedCatalog(catalog: RelatedCatalog, changed: Array<{ path: string; content: string }>): RelatedCatalog {
  const changes = new Map(changed.map(file => [file.path.replace(/^content\//, "").replace(/\.mdx$/, ""), file.content]));
  return { version: 1, articles: catalog.articles.map(article => {
    const source = changes.get(article.slug);
    if (!source) return article;
    const value = (key: string) => readFrontmatterValue(source, key);
    return { ...article, published: value("published") !== "false", expired: value("expired") === "true", archiveOnly: value("archiveOnly") === "true",
      updated: value("updated"), endDate: value("endDate") };
  }) };
}
