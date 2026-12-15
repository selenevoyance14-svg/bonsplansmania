import {endReasons, type EndAction} from "../../src/lib/offer-closure";
import { parisDay } from "../../src/lib/deal-archive";
export type DealAction = "update" | "raise" | "archive" | "restore";
function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function readFrontmatterValue(source: string, key: string): string | undefined {
  const frontmatter = source.startsWith("---\n") ? source.slice(4, source.indexOf("\n---", 4)) : "";
  const match = frontmatter.match(new RegExp(`^${escapeRegExp(key)}:\\s*(?:"([^"]*)"|'([^']*)'|(.+?))\\s*$`, "m"));
  return match ? match[1] ?? match[2] ?? match[3] : undefined;
}

function primaryEuroPrice(value?: string): string | undefined {
  return value?.match(/\d{1,4}(?:[ .]\d{3})*(?:[,.]\d{1,2})?\s*€/u)?.[0];
}

function setFrontmatterValue(source: string, key: string, value: string | boolean): string {
  const separator = source.indexOf("\n---", 3);
  if (!source.startsWith("---\n") || separator < 0) throw new Error("Frontmatter introuvable");
  const rendered = typeof value === "boolean" ? String(value) : `"${value.replace(/"/g, "\\\"")}"`;
  const expression = new RegExp(`^${escapeRegExp(key)}:.*$`, "m");
  if (expression.test(source.slice(0, separator))) return source.replace(expression, `${key}: ${rendered}`);
  return `${source.slice(0, separator)}\n${key}: ${rendered}${source.slice(separator)}`;
}

export function updateArticle(source: string, action: DealAction, requestedPrice?: string, closure?: EndAction): string {
  let next = source;
  const price = requestedPrice?.trim();
  if (action !== "archive" && action !== "restore" && price) {
    const previousPrice = readFrontmatterValue(next, "price");
    const previousPrimaryPrice = primaryEuroPrice(previousPrice) || primaryEuroPrice(readFrontmatterValue(next, "title"));
    const requestedPrimaryPrice = primaryEuroPrice(price);
    if (previousPrimaryPrice && requestedPrimaryPrice && previousPrimaryPrice !== requestedPrimaryPrice) {
      next = next.replace(new RegExp(escapeRegExp(previousPrimaryPrice), "g"), requestedPrimaryPrice);
    }
    next = setFrontmatterValue(next, "price", price);
  }
  if (action === "archive") {
    if (closure) {
      next = setFrontmatterValue(next, "archiveReason", endReasons[closure.reason]);
      next = setFrontmatterValue(next, "archiveCheckedAt", closure.verifiedAt);
      next = setFrontmatterValue(next, "archiveEvidenceField", closure.source === "editorial" ? "editorial" : closure.source === "document" ? "offerEndSource" : "affiliateUrl");
    }
    next = setFrontmatterValue(next, "archivePreviousFeatured", readFrontmatterValue(next, "featured") === "true");
    next = setFrontmatterValue(next, "expired", true);
    next = setFrontmatterValue(next, "remount", false);
    next = setFrontmatterValue(next, "featured", false);
  } else if (action === "restore") {
    next = setFrontmatterValue(next, "expired", false);
    next = setFrontmatterValue(next, "featured", readFrontmatterValue(next, "archivePreviousFeatured") === "true");
    next = setFrontmatterValue(next, "remount", false);
  } else if (action === "raise") {
    next = setFrontmatterValue(next, "updated", parisDay());
    next = setFrontmatterValue(next, "expired", false);
  }
  return next;
}
