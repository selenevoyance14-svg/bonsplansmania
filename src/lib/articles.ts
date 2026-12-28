import {readPriceReview} from "./price-review";
import {contestFor,cleanContestTitle} from "./contests";
import {campaignFor} from "./test-campaign";
import { merchantHeading } from "./product-heading";
import { individualAmazon } from "./amazon-heading";
import { multipleChoices } from "./article-commerce";
import { readGuide, type ProductGuide } from "./product-guide";
import { priorityEligible, MANUAL_DEAL_CATEGORIES, offerHasEnded } from "./deal-archive";
import fs from "fs";
import { productTopicMatcher } from "@/lib/seo-editorial";
import path from "path";
import matter from "gray-matter";
import readingTime from "reading-time";
import { parsePrice } from "@/lib/price";
import { slugifyTag } from "@/lib/tag-pages";
import { getMerchantName } from "@/lib/merchant";

const CONTENT_DIR = path.join(process.cwd(), "content");
const FALLBACK_ARTICLE_IMAGE = "/images/articles/_placeholder-bonsplansmania.png";
const ARTICLE_IMAGES_DIR = path.join(
  process.cwd(),
  "public",
  "images",
  "articles"
);
const ARTICLE_IMAGE_FILENAMES = new Set(
  fs.existsSync(ARTICLE_IMAGES_DIR) ? fs.readdirSync(ARTICLE_IMAGES_DIR) : []
);
const LEGACY_PLACEHOLDER_IMAGES = new Set([
  "/images/articles/_placeholder-bonsplansmania.png",
  "/images/placeholder.svg",
]);
const GENERATED_BRANDED_IMAGE_FILENAMES = new Set(
  [...ARTICLE_IMAGE_FILENAMES].filter((filename) => {
    const filePath = path.join(ARTICLE_IMAGES_DIR, filename);
    try {
      const beginning = fs.readFileSync(filePath, "utf8").slice(0, 2000);
      return beginning.includes("<svg") && beginning.includes("BonsPlansMania.fr");
    } catch {
      return false;
    }
  })
);
const AMAZON_PARTNER_TAG = "lebrunnathali-21";

function isAmazonUrl(value: unknown): boolean {
  if (typeof value !== "string") return false;
  try {
    const hostname = new URL(value).hostname.toLowerCase();
    return (
      hostname === "amzn.to" ||
      hostname === "amzn.eu" ||
      hostname === "link.amazon" ||
      hostname === "amazon.fr" ||
      hostname.endsWith(".amazon.fr")
    );
  } catch {
    return false;
  }
}

function isAmazonArticle(data: Record<string, unknown>, content: string): boolean {
  // Certains comparatifs renvoient vers une enseigne principale tout en citant
  // des alternatives Amazon dans leur contenu. Ils ne doivent pas afficher
  // l'encart de prix Amazon avec le lien affilié de l'enseigne principale.
  if (data.amazonArticle === false) return false;

  const tags = Array.isArray(data.tags) ? data.tags : [];
  return (
    isAmazonUrl(data.affiliateUrl) ||
    tags.some((tag) => typeof tag === "string" && /amazon/i.test(tag)) ||
    (typeof data.title === "string" && /amazon/i.test(data.title)) ||
    /https?:\/\/(?:www\.)?(?:amazon\.fr|amzn\.to|amzn\.eu|link\.amazon)\//i.test(content)
  );
}

/**
 * Les prix, notes et volumes d'avis Amazon ne sont pas publiés sans PA-API.
 * Les liens affiliés et l'analyse éditoriale restent intacts.
 */
export function sanitizeAmazonClaims(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  return value
    .replace(
      /[^.!?\n]*(?:\b[0-5](?:[,.]\d+)?[ \t]*\/[ \t]*5\b|\b\d[\d\u00a0 ]*(?:avis|commentaires)(?:[ \t]+clients?)?\b)[^.!?\n]*[.!?]?/giu,
      ""
    )
    .replace(
      /(?:\*{1,2})?\b[0-5](?:[,.]\d+)?[ \t]*\/[ \t]*5\b(?:\*{1,2})?/giu,
      "note à consulter sur Amazon"
    )
    .replace(
      /(?:\*{1,2})?\b\d[\d\u00a0 ]*(?:avis|commentaires)(?:[ \t]+clients?)?\b(?:\*{1,2})?/giu,
      "avis clients à consulter sur Amazon"
    )
    // Supprime les anciens prix/remises fixes : le prix actuel est affiché
    // séparément par AmazonLiveOffer grâce à l'API officielle Amazon.
    .replace(
      /[ \t]+(?:à|au prix de|pour|dès|à partir de)[ \t]+(?:\*{1,2})?\d[\d\u00a0 ]*(?:[,.]\d{1,2})?[ \t\u00a0]*(?:€|euros?)(?:\*{1,2})?(?:[ \t]+au lieu de[ \t]+(?:\*{1,2})?\d[\d\u00a0 ]*(?:[,.]\d{1,2})?[ \t\u00a0]*(?:€|euros?)(?:\*{1,2})?)?/giu,
      ""
    )
    .replace(
      /(?:\*{1,2})?\b\d[\d\u00a0 ]*(?:[,.]\d{1,2})?[ \t\u00a0]*(?:€|euros?)(?:\*{1,2})?(?:[ \t]+au lieu de[ \t]+(?:\*{1,2})?\d[\d\u00a0 ]*(?:[,.]\d{1,2})?[ \t\u00a0]*(?:€|euros?)(?:\*{1,2})?)?/giu,
      ""
    )
    .replace(/\s*\((?:\*{1,2})?(?:−|-)?\s*\d{1,2}\s*%(?:\*{1,2})?[^)]*\)/giu, "")
    .replace(/(?:\*{1,2})?(?:−|-)\s*\d{1,2}\s*%(?:\*{1,2})?/giu, "")
    .replace(/,?\s+soit\s+\d{1,2}\s*%\s+d['’]?économie/giu, "")
    .replace(/\b(?:passent|tombent)\s+(?:sur|chez) Amazon/giu, "sont disponibles sur Amazon")
    .replace(/\b(?:passe|tombe)\s+(?:sur|chez) Amazon/giu, "est disponible sur Amazon")
    // Le retrait d'un prix placé juste après un verbe ne doit jamais laisser
    // un titre ou une phrase tronqués (ex. « le produit tombe »).
    .replace(/\b(?:passent|tombent)(?=\s*(?:$|[.!?:,;|\n]))/giu, "sont en promotion sur Amazon")
    .replace(/\b(?:passe|tombe)(?=\s*(?:$|[.!?:,;|\n]))/giu, "est en promotion sur Amazon")
    .replace(/\bsont proposé(?:e)?s?(?=\s*(?:$|[.!?:,;|\n]))/giu, "sont disponibles sur Amazon")
    .replace(/\best proposé(?:e)?(?=\s*(?:$|[.!?:,;|\n]))/giu, "est disponible sur Amazon")
    .replace(
      /\b[Ll]e prix de(?=\s+(?:apparaît|semble|reste|est)\b)/giu,
      "Le tarif affiché sur Amazon"
    )
    .replace(
      /\bface à (?:son|le|un) prix (?:normal|habituel|conseillé|de comparaison) de(?=\s*[.,;:!?]|$)/giu,
      "par rapport au prix de comparaison affiché sur Amazon"
    )
    .replace(
      /\b(?:son|le|un) prix (?:normal|habituel|conseillé|de comparaison) de(?=\s*[.,;:!?]|$)/giu,
      "le prix de comparaison affiché sur Amazon"
    )
    .replace(/\bprix actuel à vérifier(?:\s+sur Amazon)?/giu, "offre actuelle sur Amazon")
    .replace(/,?[ \t]+ce qui revient à seulement[ \t]+(?:la paire)?\*{0,2}/giu, "")
    .replace(/^-[ \t]+(?:\*{0,2})?(?:de réduction|la paire)(?:\*{0,2})?[ \t]+—.*$/gimu, "")
    .replace(/^-[ \t]+\*{0,2}Livraison gratuite\*{0,2}[ \t]+sur les commandes Amazon de[ \t]*\+.*$/gimu, "- **Livraison** selon les conditions affichées sur Amazon")
    .replace(/À[ \t]+la paire de [^,.]+,[ \t]+c'est imbattable\./giu, "Avec ce grand format, l'offre est économique et pratique.")
    .replace(/\b(?:la paire|de réduction)\*{1,2}/giu, (match) => match.replace(/\*+/g, ""))
    .replace(/\s*(?:—|,)?\s*(?:soit\s*)?(?:d['’]?économie|d economie)(?:\s+de)?(?=\s*[.,]|$)/giu, "")
    .replace(/,?\s+soit(?=\s*[.,])/giu, "")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\s+([,.;:!?])/g, "$1")
    .replace(/\(\s*\)/g, "")
    .trim();
}

export function sanitizeAmazonContent(content: string, preserveManualPrices = false): string {
  const withoutStoredAmazonImages = content.replace(
    /^!?\[[^\]]*\]\(\/images\/amazon\/[^)]+\)\s*$/gimu,
    ""
  );
  // `amazonPriceOverride` indique qu'un prix (coupon/code compris) a été
  // vérifié et saisi manuellement. Dans ce cas, on conserve le texte de
  // l'offre au lieu de le transformer en phrase incomplète.
  if (preserveManualPrices) return withoutStoredAmazonImages.trim();

  return (sanitizeAmazonClaims(withoutStoredAmazonImages) || "")
    // Un ancien prix entouré de Markdown pouvait laisser un marqueur gras
    // orphelin après sa suppression. Le texte reste volontairement sans gras
    // plutôt que de casser tout le rendu de l'article.
    .replace(/\*{1,3}/g, "")
    .replace(/[ \t]*\(au lieu de[ \t]*,[ \t]*(?:soit[ \t]*)?(?:sur Amazon)?[.,]?[ \t]*\)/giu, "")
    .replace(
      /^\|([ \t]*[^|\n]*\bPrix\b[^|\n]*[ \t]*)\|[ \t]*\|$/gimu,
      "|$1| Voir le prix actuel sur Amazon |"
    )
    .replace(/(💰[ \t]*Prix[ \t]*:)[ \t]*[.,]/giu, "$1 voir le prix actuel sur Amazon.")
    .replace(/[ \t]+au lieu de(?=[ \t]*[.,;:!?])/giu, "")
    .replace(/,?[ \t]+soit(?=[ \t]*[.,;:!?])/giu, "")
    .replace(/\n{3,}/g, "\n\n");
}

function secureAmazonAffiliateUrl(url: unknown): string | undefined {
  if (typeof url !== "string" || !url.trim()) return undefined;

  const value = url.trim();

  try {
    const parsed = new URL(value);
    if (
      parsed.hostname === "amazon.fr" ||
      parsed.hostname.endsWith(".amazon.fr")
    ) {
      parsed.searchParams.set("tag", AMAZON_PARTNER_TAG);
      return parsed.toString();
    }
  } catch {
    return value;
  }

  return value;
}

function extractAmazonAsin(data: Record<string, unknown>, content: string): string | undefined {
  const explicit = typeof data.amazonAsin === "string" ? data.amazonAsin.trim().toUpperCase() : "";
  if (/^[A-Z0-9]{10}$/.test(explicit)) return explicit;

  const candidates = [data.affiliateUrl, content]
    .filter((value): value is string => typeof value === "string")
    .join("\n");
  const match = candidates.match(/amazon\.fr\/[^\s)"']*\/dp\/([A-Z0-9]{10})/i)
    || candidates.match(/amazon\.fr\/dp\/([A-Z0-9]{10})/i);
  return match?.[1]?.toUpperCase();
}

function resolveArticleImage(image: unknown): string {
  const value =
    typeof image === "string" && image.trim()
      ? image.trim()
      : FALLBACK_ARTICLE_IMAGE;

  if (LEGACY_PLACEHOLDER_IMAGES.has(value)) return FALLBACK_ARTICLE_IMAGE;

  if (!value.startsWith("/images/articles/")) return value;

  const filename = value.slice("/images/articles/".length);
  return ARTICLE_IMAGE_FILENAMES.has(filename) && !GENERATED_BRANDED_IMAGE_FILENAMES.has(filename)
    ? value
    : FALLBACK_ARTICLE_IMAGE;
}

// Cache mémoire pour éviter de relire 1105 fichiers à chaque appel
let _fileMapCache: Map<string, string> | null = null;
let _allArticlesCache: Article[] | null = null;
let _allPublishedArticlesCache: Article[] | null = null;

export interface ArticleMeta {
  contest?: import("@/lib/contests").Contest;
  campaign?: import("@/lib/test-campaign").Campaign;
  guide?: ProductGuide;
  offerEndConfirmed?: boolean;
  offerEndSource?: string;
  offerEndReason?: string;
  slug: string;
  title: string;
  description: string;
  date: string;
  updated?: string;
  /** Si false, `updated` reste une date éditoriale mais ne modifie pas l'ordre des listes. */
  remount?: boolean;
  category: string;
  adventYear?: number;
  tags: string[];
  image: string;
  imageAlt: string;
  rating?: number;
  price?: string;
  priceReview?: import("./price-review").PriceReview;
  /** Prix habituel affiché barré à côté du prix promotionnel. */
  prix_origine?: string;
  referenceLabel?: string;
  /** Frais de livraison affichés à côté du prix (ex. "Gratuit" ou "4,99 €"). */
  seller?: string;
  variant?: string;
  deliveryPrice?: string;
  /** Nom de l'enseigne affiché avec le prix. Déduit automatiquement du lien affilié. */
  merchant?: string;
  /** Prix Amazon relevé manuellement quand Creators API ne renvoie aucune offre. */
  amazonPriceOverride?: boolean;
  hideReferencePriceInTitle?: boolean;
  affiliateUrl?: string;
  /** Alias court utilisé par la Pages Function pour générer le lien /go/<alias>. */
  affiliateAlias?: string;
  /** Liens affiliés secondaires, rendus eux aussi via /go/<alias>. */
  affiliateLinks?: Array<{ alias: string; url: string }>;
  affiliateLabel?: string;
  hideHeaderCta?: boolean;
  hideOfferSummary?: boolean;
  /** Masque la ligne de date dans la carte de presentation, sans modifier les dates SEO. */
  hideOfferDate?: boolean;
  /** Guides multi-produits : seuls les boutons éditoriaux du contenu sont affichés. */
  promoOfferIds?: string[];
  hideAutomaticCtas?: boolean;
  amazonAsin?: string;
  readingTime: string;
  published: boolean;
  featured?: boolean;
  seoTitle?: string;
  seoDescription?: string;
  /** URL canonique alternative pour regrouper les doublons éditoriaux sans casser leurs anciennes URL. */
  canonical?: string;
  expired?: boolean;
  supportAliases?: string[];
  archiveOnly?: boolean;
  /** Bon plan permanent (cashback, parrainage, plateforme durable). Désactive le bandeau "post >3 semaines". */
  evergreen?: boolean;
  /** Date de fin de l'offre/concours au format YYYY-MM-DD. Si dépassée, l'article est considéré comme expiré. */
  endDate?: string;
  productHeading?: import("./product-heading").ProductHeading;
  amazonHeading?: import("./amazon-heading").AmazonHeading;
  amazonDisplay?: Partial<import("./amazon-heading").AmazonHeading>;
  merchantTip?: string;
  deal?: import("./deal-model").Deal;
  dealOfDay?: boolean;
  noindex?: boolean;
  /** Produit précis vérifié, jamais un programme ni une sélection. */
  schemaProduct?: boolean;
  /** Conserver une offre expirée qui reçoit encore des clics, après audit Search Console. */
  keepIndexedWhenExpired?: boolean;
}

export interface Article {
  meta: ArticleMeta;
  content: string;
}

function findMdxFiles(dir: string): { slug: string; filePath: string }[] {
  if (!fs.existsSync(dir)) return [];
  const results: { slug: string; filePath: string }[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...findMdxFiles(fullPath));
    } else if (entry.name.endsWith(".mdx")) {
      results.push({ slug: entry.name.replace(/\.mdx$/, ""), filePath: fullPath });
    }
  }
  return results;
}

function getFileMap(): Map<string, string> {
  if (_fileMapCache) return _fileMapCache;
  const map = new Map<string, string>();
  for (const { slug, filePath } of findMdxFiles(CONTENT_DIR)) {
    map.set(slug, filePath);
  }
  _fileMapCache = map;
  return map;
}

export function getArticleSlugs(): string[] {
  return Array.from(getFileMap().keys());
}

export function getArticleBySlug(slug: string): Article | null {
  const filePath = getFileMap().get(slug);
  if (!filePath || !fs.existsSync(filePath)) return null;
  const fileContent = fs.readFileSync(filePath, "utf-8");
  const { data, content } = matter(fileContent);
  const guide = readGuide(data);
  const amazonArticle = !guide && isAmazonArticle(data, content);
  const preserveManualAmazonPrices = amazonArticle && data.amazonPriceOverride === true;
  const configuredPrice = [data.price, data.prix]
    .find((value): value is string => typeof value === "string" && Boolean(value.trim()))
    ?.trim();
  const safeContent = amazonArticle
    ? sanitizeAmazonContent(content, preserveManualAmazonPrices)
    : content;
  const sanitizeAmazonMetadata = (value: unknown) =>
    preserveManualAmazonPrices ? (typeof value === "string" ? value : undefined) : sanitizeAmazonClaims(value);
  const sanitizedTitle = amazonArticle ? sanitizeAmazonMetadata(data.title) : data.title;
  const sanitizedDescription = amazonArticle ? sanitizeAmazonMetadata(data.description) : data.description;
  const sanitizedSeoDescription = amazonArticle ? sanitizeAmazonMetadata(data.seoDescription) : data.seoDescription;
  const amazonDescriptionFallback = amazonArticle && typeof sanitizedTitle === "string" && sanitizedTitle
    ? `Découvrez ${sanitizedTitle} : caractéristiques, conseils et disponibilité actuelle sur Amazon.`
    : "";
  // Une phrase composée uniquement d'un prix, d'une note et d'un volume
  // d'avis peut être entièrement supprimée par le nettoyage Amazon. Dans ce
  // cas, réutiliser la meilleure description restante évite une balise meta
  // vide et un sous-titre absent sur la fiche.
  const safeDescription = sanitizedDescription || sanitizedSeoDescription || amazonDescriptionFallback;
  const safeSeoDescription = sanitizedSeoDescription || sanitizedDescription || amazonDescriptionFallback || undefined;
  const stats = readingTime(safeContent);
  const category = data.category || "bon-plan";
  const expired = data.expired === true;
  const endDate = data.endDate;
  const article: Article = {
    meta: {
      slug,
      title: sanitizedTitle || "",
      description: safeDescription || "",
      date: data.date || new Date().toISOString(),
      updated: data.updated,
      remount: data.remount,
      category,
      ...(category === "calendrier-avent" && data.advent?.year ? { adventYear: Number(data.advent.year) } : {}),
      tags: data.tags || [],
      image: amazonArticle && typeof data.image === "string" && data.image.startsWith("/images/amazon/")
          ? FALLBACK_ARTICLE_IMAGE
          : resolveArticleImage(data.image),
      imageAlt: (amazonArticle ? sanitizeAmazonMetadata(data.imageAlt || data.title) : data.imageAlt || data.title) || "",
      rating: amazonArticle ? undefined : data.rating,
      ...(guide ? { guide } : {}),
      priceReview: !guide && !amazonArticle ? readPriceReview(data.priceReview) : undefined,
      price: guide ? undefined : amazonArticle
        ? configuredPrice && (/^indisponible/i.test(configuredPrice) || data.amazonPriceOverride === true)
          ? configuredPrice
          : undefined
        : configuredPrice,
      referenceLabel: typeof data.referenceLabel === "string" ? data.referenceLabel.trim() : undefined,
      prix_origine: [data.prix_origine, data.oldPrice, data.originalPrice]
        .find((value): value is string => typeof value === "string" && Boolean(value.trim()))
        ?.trim(),
      seller: typeof data.seller==="string" ? data.seller : undefined,
      variant: typeof data.variant==="string" ? data.variant : undefined,
      deliveryPrice: [data.deliveryPrice, data.shippingPrice, data.livraison]
        .find((value): value is string => typeof value === "string" && Boolean(value.trim()))
        ?.trim(),
      merchant: getMerchantName(data.affiliateUrl, data.merchant),
      amazonPriceOverride: amazonArticle && data.amazonPriceOverride === true,
      hideReferencePriceInTitle: data.hideReferencePriceInTitle === true,
      affiliateUrl: secureAmazonAffiliateUrl(data.affiliateUrl),
      affiliateAlias: typeof data.affiliateAlias === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(data.affiliateAlias.trim())
        ? data.affiliateAlias.trim()
        : undefined,
      affiliateLinks: Array.isArray(data.affiliateLinks)
        ? data.affiliateLinks.flatMap((link: unknown) => {
            if (!link || typeof link !== "object") return [];
            const candidate = link as { alias?: unknown; url?: unknown };
            const alias = typeof candidate.alias === "string" ? candidate.alias.trim() : "";
            const url = typeof candidate.url === "string" ? candidate.url.trim() : "";
            return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(alias) && /^https?:\/\//i.test(url)
              ? [{ alias, url }]
              : [];
          })
        : undefined,
      affiliateLabel: data.affiliateLabel,
      hideHeaderCta: data.hideHeaderCta === true,
      hideOfferSummary: data.hideOfferSummary === true,
      hideOfferDate: data.hideOfferDate === true,
      promoOfferIds: Array.isArray(data.promoOfferIds) ? data.promoOfferIds.filter((id: unknown) => typeof id === "string") : typeof data.promoOfferId === "string" ? [data.promoOfferId] : undefined,
      hideAutomaticCtas: !!guide || data.hideAutomaticCtas === true,
      amazonAsin: amazonArticle ? extractAmazonAsin(data, content) : undefined,
      readingTime: stats.text.replace("min read", "min"),
      published: data.published !== false,
      featured: data.featured || false,
      seoTitle: amazonArticle ? sanitizeAmazonMetadata(data.seoTitle) : data.seoTitle,
      seoDescription: safeSeoDescription,
      canonical: typeof data.canonical === "string" ? data.canonical : undefined,
      expired,
      supportAliases: data.contentType === "product" && !data.products && !data.presentation && Array.isArray(data.supportAliases)
        ? data.supportAliases.filter((alias: unknown) => typeof alias === "string" && alias !== (data.affiliateAlias || slug)) : undefined,
      archiveOnly: data.archiveOnly === true,
      evergreen: data.evergreen || false,
      endDate,
      offerEndConfirmed: data.offerEndConfirmed === true,
      offerEndSource: typeof data.offerEndSource === "string" ? data.offerEndSource : undefined,
      offerEndReason: typeof data.offerEndReason === "string" ? data.offerEndReason : undefined,
      amazonDisplay: amazonArticle && data.amazonDisplay && typeof data.amazonDisplay === "object" ? data.amazonDisplay : undefined,
      merchantTip: typeof data.merchantTip === "string" ? data.merchantTip : undefined,
      deal: data.deal?.kind === "single" && amazonArticle ? data.deal : undefined,
      dealOfDay: data.dealOfDay || false,
      noindex: data.noindex || false,
      schemaProduct: typeof data.schemaProduct === "boolean" ? data.schemaProduct : undefined,
      keepIndexedWhenExpired: data.keepIndexedWhenExpired === true,
    },
    content: safeContent,
  };
  if(category === "concours"){
    article.meta.title=cleanContestTitle(article.meta.title)
    const game=contestFor(article.meta,safeContent,data.contest,data.contestHasPurchase)
    article.meta.contest=game
    article.meta.endDate=game.end
    article.meta.image=game.image
    article.meta.imageAlt=game.alt
  }
  if(category === "test-gratuit"){
    article.meta.title = article.meta.title.replace(/(jusqu[’']au \d+ \p{L}+(?: \d{4})?)\s*[—–-]\s*\1$/iu, "$1")
    article.meta.campaign = campaignFor(article.meta, safeContent, data.campaign)
    article.meta.endDate = article.meta.campaign.end
  }
  if (amazonArticle && article.meta.published && !isEffectivelyExpired(article.meta)
      && !data.presentation && !multipleChoices(safeContent, article.meta.supportAliases)) {
    article.meta.amazonHeading = individualAmazon(article.meta, safeContent);
  }
  if (article.meta.published && !isEffectivelyExpired(article.meta)) {
    article.meta.productHeading = article.meta.amazonHeading
      ? {...article.meta.amazonHeading, merchant: "Amazon"}
      : article.meta.deal?.kind === "single" && article.meta.amazonAsin
        ? { title: article.meta.title, detail: "", intro: article.meta.description, merchant: "Amazon" }
        : merchantHeading(article.meta, data, multipleChoices(safeContent, article.meta.supportAliases));
  }
  return article;
}

const TEMPORARY_OFFER_LIFETIME_MS = 21 * 24 * 60 * 60 * 1000;
const TEMPORARY_DEAL_CATEGORIES = new Set([
  "bon-plan",
  "bon-plan-beaute",
  "box-beaute",
  "code-promo",
  "calendrier-avent",
]);

/** Les offres du cockpit sont archivées uniquement par validation manuelle.
 * Les autres types de contenu conservent leurs règles de fin existantes.
 */
export function isEffectivelyExpired(
  meta: Pick<ArticleMeta, "expired" | "endDate"> &
    Partial<Pick<ArticleMeta, "title" | "description" | "price" | "tags" | "date" | "updated" | "category" | "evergreen">>
): boolean {
  if (meta.expired) return true;
  // These offers enter the archive only after an explicit editorial action.
  if (meta.category && MANUAL_DEAL_CATEGORIES.has(meta.category)) return false;
  if (offerHasEnded(meta.endDate)) return true;
  const isAmazonCoupon = meta.tags?.some(
    (tag) => tag.toLocaleLowerCase("fr-FR") === "coupon-amazon"
  );
  const searchable = [meta.title, meta.description, meta.price, ...(meta.tags ?? [])]
    .filter(Boolean)
    .join(" ");
  const isRefundOrLoyaltyOffer = Boolean(meta.category && TEMPORARY_DEAL_CATEGORIES.has(meta.category))
    && /100\s*%\s*(?:rembours|cagnott|crédit)|rembours|cagnott|crédité.+carte|carte.+crédité/i.test(searchable);
  const checkedAt = meta.updated || meta.date;
  if (!meta.evergreen && (isAmazonCoupon || isRefundOrLoyaltyOffer) && checkedAt) {
    const checkedTime = new Date(checkedAt.includes("T") ? checkedAt : `${checkedAt}T12:00:00`).getTime();
    if (Number.isFinite(checkedTime) && Date.now() - checkedTime > TEMPORARY_OFFER_LIFETIME_MS) {
      return true;
    }
  }
  return false;
}

/**
 * Indique si un article se termine prochainement (par défaut dans les 7 prochains jours).
 * Renvoie false si l'article n'a pas de endDate ou s'il est déjà expiré.
 */
export function expiresSoon(meta: Pick<ArticleMeta, "expired" | "endDate">, daysThreshold = 7): boolean {
  if (!meta.endDate) return false;
  if (isEffectivelyExpired(meta)) return false;
  const end = new Date(meta.endDate + "T23:59:59").getTime();
  const diffDays = (end - Date.now()) / (1000 * 60 * 60 * 24);
  return diffDays <= daysThreshold;
}

/**
 * Date utilisée pour le tri : max(date, updated), sauf si `remount: false`.
 * Cela permet de corriger une fiche et d'afficher sa date de vérification sans
 * la faire revenir en tête des listes.
 */
export function getEffectiveSortDate(meta: Pick<ArticleMeta, "date" | "updated" | "remount">): number {
  const dateTime = new Date(meta.date).getTime();
  if (meta.updated && meta.remount !== false) {
    const updatedTime = new Date(meta.updated).getTime();
    if (Number.isFinite(updatedTime) && updatedTime > dateTime) return updatedTime;
  }
  return dateTime;
}

export function getAllArticles(): Article[] {
  if (_allArticlesCache) return _allArticlesCache;
  _allArticlesCache = getArticleSlugs()
    .map((slug) => getArticleBySlug(slug))
    // Un article archivé reste accessible par son URL pour conserver
    // l'historique et éviter un lien mort, mais il ne doit plus réapparaître
    // dans l'accueil, les catégories, la recherche ou les listes éditoriales.
    .filter(
      (a): a is Article =>
        a !== null && a.meta.published && !isEffectivelyExpired(a.meta)
    )
    .sort((a, b) => {
      const aExp = isEffectivelyExpired(a.meta);
      const bExp = isEffectivelyExpired(b.meta);
      if (aExp !== bExp) return aExp ? 1 : -1;
      return getEffectiveSortDate(b.meta) - getEffectiveSortDate(a.meta);
    });
  return _allArticlesCache;
}

/**
 * Retourne tous les articles publiés, y compris ceux qui sont archivés.
 * Cette liste sert notamment à générer leurs routes statiques afin qu'un
 * article terminé reste consultable depuis les pages d'archives.
 */
export function getAllPublishedArticles(): Article[] {
  if (_allPublishedArticlesCache) return _allPublishedArticlesCache;
  _allPublishedArticlesCache = getArticleSlugs()
    .map((slug) => getArticleBySlug(slug))
    .filter((article): article is Article => article !== null && article.meta.published);
  return _allPublishedArticlesCache;
}

export function getArticlesByCategory(category: string): Article[] {
  const articles = getAllArticles().filter(
    (a) => a.meta.category === category && !a.meta.archiveOnly
  );
  return [...articles].sort((a, b) => {
    const aExp = isEffectivelyExpired(a.meta);
    const bExp = isEffectivelyExpired(b.meta);
    if (aExp !== bExp) return aExp ? 1 : -1;
    return getEffectiveSortDate(b.meta) - getEffectiveSortDate(a.meta);
  });
}

/**
 * Retourne les contenus publiés mais archivés d'une catégorie.
 * Ils restent accessibles par leur URL et peuvent ainsi alimenter une page
 * d'archives sans revenir dans les listes de contenus actifs.
 */
export function getArchivedArticlesByCategory(category: string): Article[] {
  return getArticleSlugs()
    .map((slug) => getArticleBySlug(slug))
    .filter(
      (article): article is Article =>
        article !== null &&
        article.meta.published &&
        article.meta.category === category &&
        isEffectivelyExpired(article.meta)
    )
    .sort((a, b) => {
      const aDate = a.meta.endDate || a.meta.updated || a.meta.date;
      const bDate = b.meta.endDate || b.meta.updated || b.meta.date;
      return new Date(bDate).getTime() - new Date(aDate).getTime();
    });
}

/**
 * Retourne toutes les offres archivées, quelle que soit leur catégorie.
 * Cette source unique alimente la pagination de /archives et évite de charger
 * plusieurs milliers de liens dans le pied de page ou sur une seule page.
 */
export function getArchivedArticles(): Article[] {
  return getAllPublishedArticles()
    .filter((article) => isEffectivelyExpired(article.meta))
    .sort((a, b) => {
      const aDate = a.meta.endDate || a.meta.updated || a.meta.date;
      const bDate = b.meta.endDate || b.meta.updated || b.meta.date;
      return new Date(bDate).getTime() - new Date(aDate).getTime();
    });
}

/**
 * Les offres ponctuelles terminées sont désindexées. Un ancien contenu de fond
 * peut rester indexable lorsqu'il est explicitement permanent (`evergreen`) ou
 * lorsqu'il s'agit d'un guide/comparatif qui conserve une valeur éditoriale.
 */
export function shouldNoIndexArchivedArticle(meta: ArticleMeta): boolean {
  if (!isEffectivelyExpired(meta)) return Boolean(meta.noindex);
  if (meta.noindex) return true;
  if (meta.evergreen || meta.keepIndexedWhenExpired) return false;
  return meta.category !== "comparatif" && meta.category !== "test-avis";
}

export function getFeaturedArticles(): Article[] {
  return getAllArticles().filter((a) => a.meta.featured);
}

/**
 * Returns the "Deal of the Day" article.
 * Priority:
 *   1. Manual override: any non-expired article with `dealOfDay: true`
 *   2. Auto fallback: best % discount among non-expired articles published in the last 7 days
 * Returns null if nothing qualifies.
 */
export function getDealOfDay(): Article | null {
  const all = getAllArticles().filter((a) => priorityEligible(a.meta) && !isEffectivelyExpired(a.meta));

  const manual = all.find((a) => a.meta.dealOfDay);
  if (manual) return manual;

  const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  let best: { article: Article; pct: number } | null = null;
  for (const a of all) {
    const t = new Date(a.meta.date + "T12:00:00").getTime();
    if (t < sevenDaysAgo) continue;
    if (!a.meta.price) continue;
    const { nowAmount, wasAmount, discountPct } = parsePrice(a.meta.price);
    if (
      nowAmount === undefined ||
      wasAmount === undefined ||
      wasAmount <= nowAmount
    ) continue;
    const pct =
      discountPct ?? ((wasAmount - nowAmount) / wasAmount) * 100;
    if (!best || pct > best.pct) best = { article: a, pct };
  }
  return best?.article ?? null;
}

export function getRelatedArticles(slug: string, category: string, limit = 3, tags: string[] = []): Article[] {
  const source = getArticleBySlug(slug);
  const matches = source && productTopicMatcher(source.meta);
  const all = getAllArticles().filter((a) => a.meta.slug !== slug && !a.meta.archiveOnly)
    .filter((a) => priorityEligible(a.meta) && !isEffectivelyExpired(a.meta))
    .filter((a) => !matches || matches(a.meta));
  const normalizedTags = new Set(tags.map(slugifyTag));

  // Scoring éditorial : un tag réellement commun pèse davantage que la seule
  // appartenance à une catégorie. La normalisation évite de séparer, par
  // exemple, "Prescription Lab" et "prescription-lab".
  const now = Date.now();
  const scored = all.map((a) => {
    const sharedTags = a.meta.tags.filter((tag) => normalizedTags.has(slugifyTag(tag))).length;
    const catScore = a.meta.category === category ? 3 : 0;
    const ageMs = now - new Date(a.meta.updated || a.meta.date).getTime();
    const ageDays = ageMs / (1000 * 60 * 60 * 24);
    const freshnessScore = ageDays < 7 ? 1.5 : ageDays < 30 ? 0.75 : 0;
    const lengthScore = a.content.length > 2000 ? 0.5 : 0;
    const priceScore = a.meta.price ? 0.25 : 0;
    return { article: a, score: sharedTags * 4 + catScore + freshnessScore + lengthScore + priceScore };
  });

  const sorted = scored.sort((a, b) => b.score - a.score);
  const sameCategory = sorted.filter(({ article }) => article.meta.category === category);
  const otherCategories = sorted.filter(({ article }) => article.meta.category !== category);
  return [...sameCategory, ...otherCategories].slice(0, limit).map(({ article }) => article);
}

/**
 * Sélectionne des offres commerciales proches pour le bloc global de
 * recommandations. Les destinations sont les liens affiliés déjà relus dans
 * les articles : aucune URL marchande n'est fabriquée automatiquement.
 */
export function getAffiliateRecommendations(
  slug: string,
  category: string,
  tags: string[] = [],
  limit = 3
): Article[] {
  // Les lecteurs de programmes gratuits cherchent une inscription, pas un achat.
  if (category === "concours" || category === "test-gratuit") return [];
  const source = getArticleBySlug(slug);
  const matches = source && productTopicMatcher(source.meta);
  if (!source || source.meta.schemaProduct === false) return [];
  const normalizedTags = new Set(tags.map(slugifyTag));
  const now = Date.now();
  const candidates = getAllArticles()
    .filter((article) => article.meta.slug !== slug)
    .filter((article) => !!article.meta.affiliateUrl && article.meta.affiliateUrl !== "#")
    .filter((article) => priorityEligible(article.meta) && !isEffectivelyExpired(article.meta))
    .filter((article) => article.meta.category !== "concours" && article.meta.category !== "test-gratuit")
    .filter(article => matches && matches(article.meta))
    .map((article) => {
      const sharedTags = article.meta.tags.reduce(
        (score, tag) => score + (normalizedTags.has(slugifyTag(tag)) ? 1 : 0),
        0
      );
      const sameCategory = article.meta.category === category ? 2 : 0;
      const ageDays = (now - new Date(`${article.meta.updated || article.meta.date}T12:00:00`).getTime()) / 86_400_000;
      const freshness = ageDays <= 7 ? 2 : ageDays <= 30 ? 1 : 0;
      const featured = article.meta.featured ? 1 : 0;
      return { article, score: sharedTags * 4 + sameCategory + freshness + featured, sharedTags };
    })
    .sort((a, b) => b.score - a.score);

  const selected: Article[] = [];
  const destinations = new Set<string>();
  for (const { article } of candidates) {
    if (selected.length >= limit) break;
    const destination = article.meta.affiliateUrl!;
    if (destinations.has(destination)) continue;
    destinations.add(destination);
    selected.push(article);
  }
  return selected;
}

export function getArticlesByTag(tag: string): Article[] {
  return getAllArticles().filter((a) => a.meta.tags.includes(tag));
}

/**
 * Retourne les articles dont un tag correspond exactement au slug demandé
 * après normalisation. Contrairement à une recherche textuelle, cette fonction
 * ne rapproche jamais une marque d'un article qui la cite seulement dans son
 * titre, son contenu ou son URL.
 *
 * Exemple : les tags "Carrefour" et "carrefour" alimentent tous les deux
 * /marque/carrefour, sans inclure Greenweez ni "carrefour market" par erreur.
 */
export function getArticlesByTagSlug(tagSlug: string): Article[] {
  return getAllArticles().filter((article) =>
    article.meta.tags.some((tag) => slugifyTag(tag) === tagSlug)
  );
}

/**
 * Retourne les articles précédent et suivant (chronologiquement) dans la même catégorie.
 * Utilisé en bas d'article pour offrir une navigation séquentielle aux visiteurs et à Google
 * (renforce le maillage interne entre articles de la même catégorie).
 */
export function getPrevNextArticle(slug: string, category: string): { prev: Article | null; next: Article | null } {
  const sameCategory = getArticlesByCategory(category);
  const idx = sameCategory.findIndex((a) => a.meta.slug === slug);
  if (idx === -1) return { prev: null, next: null };
  // Articles triés par date desc (getAllArticles) → next = plus récent (idx-1), prev = plus ancien (idx+1)
  return {
    next: idx > 0 ? sameCategory[idx - 1] : null,
    prev: idx < sameCategory.length - 1 ? sameCategory[idx + 1] : null,
  };
}

/**
 * Retourne des offres multi-affiliation hors Amazon
 * (Awin, Affilae, Effiliation, Tradedoubler, TimeOne, etc.).
 * Utilisé pour le cross-sell premium en tête des articles freebies (concours, test-gratuit)
 * qui ne génèrent pas de revenu direct.
 *
 * Priorité : proximité thématique avec l'article courant, offre active, prix renseigné,
 * mise en avant éditoriale et fraîcheur. Le but est d'éviter une sélection commerciale
 * aléatoire qui ferait baisser le taux de clic.
 */
export function getTopPremiumDeals(currentSlug: string, limit = 4): Article[] {
  const PREMIUM_DOMAINS = [
    "awin1.com",
    "tidd.ly",
    "lb.affilae.com",
    "c3po.link",
    "tracking.publicidees.com",
    "track.effiliation.com",
    "clk.tradedoubler.com",
    "action.metaffiliation.com",
    "a.time1.me",
    "fnty.co",
    "lk.gt",
    "fr.igraal.com",
    "ebuyclub.com",
    "poulpeo.com",
    "ystyle.co",
    "ryt.leanature.com",
    "nwq.atida.fr",
  ];

  const isPremium = (url?: string) => {
    if (!url) return false;
    return PREMIUM_DOMAINS.some((d) => url.includes(d));
  };

  const currentArticle = getArticleBySlug(currentSlug);
  const genericTag = /^(202[0-9]|bon plan|bons plans|concours|test gratuit|test-gratuit|promo|promotion|amazon|argent|juillet-2026|juin-2026|mai-2026)$/i;
  const currentTags = new Set(
    (currentArticle?.meta.tags ?? [])
      .map((tag) => tag.trim().toLocaleLowerCase("fr"))
      .filter((tag) => tag && !genericTag.test(tag)),
  );

  const candidates = getAllArticles()
    .filter((a) => a.meta.slug !== currentSlug)
    .filter((a) => priorityEligible(a.meta) && !isEffectivelyExpired(a.meta))
    .filter((a) => isPremium(a.meta.affiliateUrl))
    .filter((a) => a.meta.image && a.meta.image !== "/images/placeholder.svg");

  const now = Date.now();
  const sharedTagCount = (article: Article) =>
    article.meta.tags.reduce((count, tag) => {
      const normalized = tag.trim().toLocaleLowerCase("fr");
      return count + (currentTags.has(normalized) ? 1 : 0);
    }, 0);

  const score = (article: Article) => {
    const sharedTags = sharedTagCount(article);
    const ageDays = Math.max(
      0,
      (now - new Date(`${article.meta.date}T12:00:00`).getTime()) /
        (1000 * 60 * 60 * 24),
    );
    const freshness = ageDays <= 7 ? 3 : ageDays <= 30 ? 2 : ageDays <= 90 ? 1 : 0;

    return (
      sharedTags * 5 +
      (article.meta.price ? 2 : 0) +
      (article.meta.featured ? 1 : 0) +
      freshness
    );
  };

  const scores = new Map(candidates.map(a => [a, score(a)]));
  candidates.sort((a, b) => {
    const scoreDifference = scores.get(b)! - scores.get(a)!;
    if (scoreDifference !== 0) return scoreDifference;
    return new Date(b.meta.date).getTime() - new Date(a.meta.date).getTime();
  });

  const relevantCandidates = candidates.filter(
    (article) => sharedTagCount(article) > 0,
  );
  const selectedCandidates =
    relevantCandidates.length > 0
      ? relevantCandidates
      : candidates.slice(0, Math.min(2, limit));

  // Diversifier par catégorie : max 2 articles de la même catégorie dans le top
  const result: Article[] = [];
  const catCount = new Map<string, number>();
  for (const a of selectedCandidates) {
    if (result.length >= limit) break;
    const c = catCount.get(a.meta.category) || 0;
    if (c >= 2) continue;
    result.push(a);
    catCount.set(a.meta.category, c + 1);
  }

  // Fallback si pas assez d'articles diversifiés
  if (result.length < limit) {
    const seen = new Set(result.map((a) => a.meta.slug));
    for (const a of selectedCandidates) {
      if (result.length >= limit) break;
      if (!seen.has(a.meta.slug)) result.push(a);
    }
  }

  return result;
}

export function getAllTags(): { tag: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const article of getAllArticles()) {
    for (const tag of article.meta.tags) {
      counts.set(tag, (counts.get(tag) || 0) + 1);
    }
  }
  return Array.from(counts.entries())
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count);
}
