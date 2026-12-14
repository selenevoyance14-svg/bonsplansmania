import type { Article } from "@/lib/articles";

export function offerLink(meta: Pick<Article["meta"], "slug" | "affiliateAlias" | "merchant">, direct: boolean, position: string) {
  return direct ? {
    href: `/go/${meta.affiliateAlias || meta.slug}`,
    target: "_blank",
    rel: "nofollow sponsored noopener",
    "data-affiliate-position": position,
    "data-affiliate-merchant": meta.merchant,
  } : { href: `/article/${meta.slug}` };
}
