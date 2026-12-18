import { getAllArticles } from "./articles";
import { cardFields } from "./card-fields";
import { active, amountOf, normalizeSearchText } from "./article-search";
import { parisDay } from "./deal-archive";
import { observed } from "./offer-observation";
import { reviewDue } from "./gift-freshness";
import { hasDirectMerchantCta } from "./article-commerce";
import {
  BRAND_DEFINITIONS,
  getNormalizedBrandTags,
  normalizeBrandTag,
} from "./brand-directory";
import { getStaticTagSlugs, slugifyTag } from "./tag-pages";
import { cents } from "./deal-model";
export function catalog() {
  const all = getAllArticles();
  const pages = getStaticTagSlugs(all.map((a) => a.meta.tags || []));
  const brands = new Map<string, string>();
  const tags = new Set(all.flatMap((a) => a.meta.tags.map(normalizeBrandTag)));
  for (const b of BRAND_DEFINITIONS)
    for (const t of getNormalizedBrandTags(b))
      if (tags.has(t)) {
        pages.add(b.slug);
        brands.set(t, b.name);
      }
  // Normalize before filtering so a single option includes every spelling.
  const labels = new Map<string, string>();
  const brandKey = (name: string) => name.trim().replace(/\s+/g, " ").toLowerCase();
  for (const name of [
    ...BRAND_DEFINITIONS.map((b) => b.name),
    "LEGO", "Dyson", "Apple", "Samsung", "VTech", "Barbie", "Ninja",
    "Clarins", "adidas", "Sony", "Philips", "Tefal", "Xiaomi", "Nuxe",
  ]) labels.set(brandKey(name), name);
  function brandLabel(value?: string) {
    if (!value?.trim()) return undefined;
    const key = brandKey(value);
    if (!labels.has(key)) labels.set(key, value.trim());
    return labels.get(key);
  }
  const rows = all
    .filter((a) => active(a.meta) && a.meta.date.slice(0, 10) <= parisDay())
    .map((a) => {
      const m = a.meta;
      const {
        slug,
        title,
        description,
        image,
        imageAlt,
        date,
        category,
        merchant,
        endDate,
        updated,
        affiliateLabel,
      } = m;
      const card = cardFields(a);
      const brand =
        m.campaign?.b ||
        m.tags.find((t) =>
          /^(lego|dyson|apple|samsung|vtech|barbie|ninja|clarins|adidas|sony|philips|tefal|xiaomi|nuxe)$/i.test(
            t,
          ),
        ) ||
        m.tags
          .map((t) => brands.get(normalizeBrandTag(t)))
          .find((t) => t && t !== merchant);
      const checked = observed(a.content) || undefined;
      const fresh =
        checked &&
        checked <= parisDay() &&
        reviewDue(checked, merchant || "") >= Date.now() &&
        !m.amazonAsin &&
        !/après (?:cagnotte|remboursement)|revient à|bon d.achat/i.test(title);
      const price = fresh ? m.price : undefined;
      const p = amountOf({ ...m, ...card, price }),
        before = cents(card.prix_origine);
      const off =
        p && before && before > p && m.referenceLabel
          ? (1 - p / before) * 100
          : undefined;
      return {
        ...card,
        slug,
        title,
        description,
        image,
        imageAlt,
        date,
        category,
        merchant,
        endDate,
        updated,
        affiliateLabel,
        brand: brandLabel(brand),
        tags: m.tags,
        price,
        checked: fresh ? checked : undefined,
        off,
        direct: hasDirectMerchantCta(m)
          ? "/go/" + (m.affiliateAlias || slug)
          : undefined,
      };
    });
  const visibleTags = new Set(rows.flatMap((r) => r.tags.map(slugifyTag)));
  const sellers = new Set(
    rows.map((r) => normalizeSearchText(r.merchant || "")),
  );
  const names = [
    ...new Set([
      ...BRAND_DEFINITIONS.map((b) => b.name),
      ...rows.flatMap((r) => [r.merchant, r.brand]),
      "Carrefour",
      "Prozis",
      "Amazon",
      "Dr Pierre Ricaud",
      "L’Occitane",
      "Greenweez",
      "YesStyle",
      "Léa Nature",
      "Biotyfull Box",
    ]),
  ];
  const shops: Record<string, string> = {};
  for (const name of names)
    if (name) {
      const slug =
        BRAND_DEFINITIONS.find((b) => b.name === name)?.slug ||
        slugifyTag(name);
      if (
        pages.has(slug) &&
        (visibleTags.has(slug) || sellers.has(normalizeSearchText(name)))
      )
        shops[name] = "/marque/" + slug;
    }
  return { rows, shops };
}
export type Catalog = ReturnType<typeof catalog>;
export type Item = Catalog["rows"][number] & {
  amount?: number;
  available?: boolean;
};
