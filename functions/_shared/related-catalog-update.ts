import type { RelatedCatalog } from "../../src/lib/related-articles";
import { amendStatus, applyStatus } from "./related-status";

export function updateRelatedCatalog(catalog: RelatedCatalog, changed: Array<{ path: string; content: string }>): RelatedCatalog {
  return applyStatus(catalog,amendStatus({version:1,changes:{}},changed));
}
