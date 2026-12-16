import { getAllArticles } from "./articles";
import { editions } from "./box-editions";
import { guideMonth, type Offer, type Edition } from "./box-plans";
import { readBox } from "./box-publication";
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

type Publication = {
  published: boolean;
  expired?: boolean;
  archiveOnly?: boolean;
  date: string;
  endDate?: string;
  affiliateAlias?: string;
  affiliateUrl?: string;
};
type Links = Record<string, { url: string }>;
export function expandEdition(
  { plans, ...edition }: Edition,
  meta: Publication | undefined,
  date: string,
  links: Links = {},
  extra: unknown = [],
): Offer[] {
  if (
    !meta?.published ||
    meta.archiveOnly ||
    meta.expired ||
    meta.date.slice(0, 10) > date ||
    (meta.endDate && meta.endDate < date) ||
    edition.until < date ||
    edition.status !== "verified" ||
    edition.checked > date
  )
    return [];
  const until =
    meta.endDate && meta.endDate < edition.until ? meta.endDate : edition.until;
  return plans.map((plan) => {
    const alias = plan.alias ?? meta.affiliateAlias ?? edition.slug;
    const target = plan.alias
      ? Array.isArray(extra) && extra.find((x) => x?.alias === alias)?.url
      : meta.affiliateUrl;
    const direct =
      plan.direct &&
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(alias) &&
      typeof target === "string" &&
      /^https?:\/\//.test(target) &&
      links[alias]?.url === target;
    return {
      ...edition,
      ...plan,
      until,
      key: edition.slug + "-" + plan.id,
      href: direct ? "/go/" + alias : null,
    };
  });
}
// Frozen migration data, never used for a later month or to override a pending review.
const legacy = new Map(editions.map((e) => [e.slug, e]));
export function publishedBox(
  meta: Publication & { slug: string; category: string },
  data: Record<string, unknown>,
  today: string,
  links: Links,
) {
  if (meta.category !== "box-beaute") return [];
  const edition =
    "boxEdition" in data ? readBox(meta.slug, data) : legacy.get(meta.slug);
  if (!edition) return [];
  return expandEdition(edition, meta, today, links, data.affiliateLinks);
}
export function getBeautyBoxCatalog(today: string) {
  const articles = getAllArticles()
    .map((a) => a.meta)
    .filter(
      (m) =>
        !m.archiveOnly &&
        m.date.slice(0, 10) <= today &&
        (!m.endDate || m.endDate >= today),
    );
  const links: Links = JSON.parse(
    fs.readFileSync(
      path.join(process.cwd(), "functions/data/affiliate-mapping.json"),
      "utf8",
    ),
  );
  const offers = articles.flatMap((m) => {
    if (m.category !== "box-beaute") return [];
    const file = path.join(process.cwd(), "content", m.slug + ".mdx");
    if (!fs.existsSync(file)) return [];
    const { data } = matter.read(file);
    const old = legacy.get(m.slug);
    if (old && !("boxEdition" in data) && data.updated > old.checked) return [];
    const rows = publishedBox(m, data, today, links);
    if (
      data.boxEdition?.status === "verified" &&
      !rows.length &&
      data.boxEdition?.month >= today.slice(0, 7)
    )
      console.warn("Box ignorée, contrôler la fiche", m.slug);
    return rows;
  });
  const order = new Map(editions.map((e, i) => [e.slug, i]));
  offers.sort((a, b) => (order.get(a.slug) ?? -1) - (order.get(b.slug) ?? -1));
  const guides = articles
    .filter((m) => m.category === "box-beaute" && guideMonth(m.slug))
    .map((m) => ({ slug: m.slug, month: guideMonth(m.slug), end: m.endDate }))
    .sort((a, b) => b.month.localeCompare(a.month));
  const tests = articles
    .filter(
      (m) =>
        m.category === "test-gratuit" &&
        m.endDate &&
        m.tags.some((tag) => /^beaut[ée]$/i.test(tag)),
    )
    .sort((a, b) => a.endDate!.localeCompare(b.endDate!))
    .slice(0, 5)
    .map(({ slug, title, endDate }) => ({ slug, title, end: endDate! }));
  return { offers, guides, tests };
}
