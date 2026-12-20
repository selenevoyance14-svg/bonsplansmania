import { ContestDetail } from "@/app/components/Contests";
import { TestDetail } from "@/app/components/TestCampaign";
import { getArticlesByCategory } from "@/lib/articles";
import { isOfferExpired } from "@/lib/article-commerce";
import { isTechArticle } from "@/lib/tech-article";
import { formatPriceLabel, extractPriceAmount, priceInRelatedTitle, titlePriceParts } from "@/lib/price";
import offerStyles from "@/app/components/offers.module.css";
import { Price } from "@/app/components/DealPilot";
import { cents } from "@/lib/deal-model";
import DealPilot from "@/app/components/DealPilot";
import { formatArchiveDate } from "@/lib/deal-archive";
import OfferGrid from "@/app/components/OfferGrid";
import { CODE_PROMO_OFFERS } from "@/lib/code-promo-offers";
import OfferCodes from "@/app/components/OfferCodes";
import {multipleChoices,purchaseTerms,wheyExample,pricedBoxOffers} from "@/lib/article-commerce";
import LiveRelatedArticles from "@/app/components/LiveRelatedArticles";
import RicaudNightGuide from "@/app/components/RicaudNightGuide";
import AdoptMiniGuide from "@/app/components/AdoptMiniGuide";
import GiftComparison from "@/app/components/GiftComparison";
import comparisonStyles from "@/app/components/GiftComparison.module.css";
import SonicareGuide from "@/app/components/SonicareGuide";
import { giftContext } from '@/lib/gift-context';
import { replaceExactAffiliateUrl } from "@/lib/affiliate-content-links";
import { canDescribeProduct } from "@/lib/seo-editorial";
import AmazonOfferText from "@/app/components/AmazonOfferText";
import { canUseLiveAmazonTitle } from "@/lib/amazon-title";
import { notFound } from "next/navigation";
import { getArticleBySlug, getRelatedArticles, getAffiliateRecommendations, getAllArticles, getAllPublishedArticles, getPrevNextArticle, isEffectivelyExpired, shouldNoIndexArchivedArticle } from "@/lib/articles";
import ProductCardTitle from "@/app/components/ProductCardTitle";
import Image from "next/image";
import type { Metadata } from "next";
import { Clock, ExternalLink, ChevronRight, Star, Scale, Heart } from "lucide-react";
import Header from "@/app/components/Header";
import NewsletterInline from "@/app/components/NewsletterInline";
import AdBlock from "@/app/components/AdBlock";
import StickyAdMobile from "@/app/components/StickyAdMobile";
import IgraalConcoursCTA from "@/app/components/IgraalConcoursCTA";
import { getStaticTagSlugs, slugifyTag } from "@/lib/tag-pages";
import BoxBeautyComparison from "@/app/components/BoxBeautyComparison";
import AmazonLiveOffer from "@/app/components/AmazonLiveOffer";
import AmazonProductImage from "@/app/components/AmazonProductImage";
import { DEFAULT_OFFER_CTA, shouldHideAmazonPrice } from "@/lib/article-commerce";
import ArticleDateLabel from "@/app/components/ArticleDateLabel";

interface PageProps { params: Promise<{ slug: string }>; }

export async function generateStaticParams() {
  return getAllPublishedArticles().map((a) => ({ slug: a.meta.slug }));
}

const staticTagSlugs = getStaticTagSlugs(
  getAllArticles().map((article) => article.meta.tags || [])
);
const articleSlugs = new Set(getAllPublishedArticles().map((article) => article.meta.slug));
const validCategorySlugs = new Set([
  "bon-plan",
  "test-gratuit",
  "test-avis",
  "test-produit",
  "comparatif",
  "concours",
  "box-beaute",
  "beaute",
  "selection",
  "calendrier",
  "calendrier-avent",
  "code-promo",
]);

function getAffiliateMerchant(value: string): string {
  try {
    const hostname = new URL(value).hostname.replace(/^www\./, "");
    if (hostname === "amazon.fr" || hostname.endsWith(".amazon.fr") || hostname === "amzn.to") return "Amazon";
    if (hostname === "prozis.com" || hostname.endsWith(".prozis.com")) return "Prozis";
    if (hostname === "yesstyle.com" || hostname.endsWith(".yesstyle.com") || hostname === "ystyle.co") return "YesStyle";
    if (hostname === "awin1.com" || hostname.endsWith(".awin1.com")) return "Awin";
    if (hostname === "track.effiliation.com") return "Effiliation";
    if (hostname === "tracking.publicidees.com" || hostname === "a.time1.me") return "TimeOne";
    return hostname;
  } catch {
    return "";
  }
}

function getStructuredImageUrl(value: string): string {
  const fallback = "/images/articles/_placeholder-bonsplansmania-beige.png";
  const image = value.toLowerCase().endsWith(".svg") ? fallback : value;
  return /^https?:\/\//i.test(image) ? image : `https://bonsplansmania.fr${image}`;
}

function normalizeContentInternalUrl(value: string): string | null {
  let url = value;

  if (/^https?:\/\/(?:www\.)?bonsplansmania\.fr/i.test(url)) {
    try {
      const parsed = new URL(url);
      url = `${parsed.pathname}${parsed.search}${parsed.hash}`;
    } catch {
      return null;
    }
  }

  const pathname = url.split(/[?#]/, 1)[0];
  const suffix = url.slice(pathname.length);

  const articleMatch = pathname.match(/^\/(?:article|blog)\/([^/]+)\/?$/);
  if (articleMatch) {
    return articleSlugs.has(articleMatch[1])
      ? `/article/${articleMatch[1]}${suffix}`
      : null;
  }

  const tagMatch = pathname.match(/^\/(?:tag|marque)\/([^/]+)\/?$/);
  if (tagMatch) {
    const tagSlug = slugifyTag(tagMatch[1]);
    return staticTagSlugs.has(tagSlug) ? `/marque/${tagSlug}${suffix}` : null;
  }

  const categoryMatch = pathname.match(/^\/categorie\/([^/]+)\/?$/);
  if (categoryMatch) {
    const aliases: Record<string, string> = {
      "bon-plan-beaute": "/bons-plans-beaute",
      box: "/categorie/box-beaute",
    };
    if (aliases[categoryMatch[1]]) return `${aliases[categoryMatch[1]]}${suffix}`;
    return validCategorySlugs.has(categoryMatch[1]) ? url : null;
  }

  const legacyAliases: Record<string, string> = {
    "/concours": "/categorie/concours",
    "/box-beaute": "/categorie/box-beaute",
    "/test-gratuit": "/categorie/test-gratuit",
    "/bons-plans-animalerie": "/categorie/bon-plan",
    "/bons-plans-auto": "/categorie/bon-plan",
    "/bons-plans-beaute-homme": "/bons-plans-beaute",
    "/bons-plans-camping": "/categorie/bon-plan",
    "/bons-plans-bureau": "/categorie/bon-plan",
    "/bons-plans-loisirs": "/categorie/bon-plan",
    "/bons-plans-mode-enfant": "/bons-plans-mode",
    "/bons-plans-mode-homme": "/bons-plans-mode",
    "/bons-plans-puericulture": "/bons-plans-bebe",
    "/bons-plans-sport": "/categorie/bon-plan",
    "/bons-plans-vetements": "/bons-plans-mode",
    "/bons-plans-voyage": "/categorie/bon-plan",
  };
  if (legacyAliases[pathname]) return `${legacyAliases[pathname]}${suffix}`;

  return url;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const article = getArticleBySlug(slug);
  if (!article) return {};
  const BASE_URL = "https://bonsplansmania.fr";
  const shouldNoIndex = shouldNoIndexArchivedArticle(article.meta);
  return {
    title: article.meta.seoTitle || article.meta.title,
    description: article.meta.seoDescription || article.meta.description,
    alternates: {
      canonical: article.meta.canonical
        ? new URL(article.meta.canonical, BASE_URL).toString()
        : `${BASE_URL}/article/${slug}`,
    },
    openGraph: {
      title: article.meta.title, description: article.meta.description,
      // Fallback /og-image.png si l'image article est en SVG : Facebook, LinkedIn, Pinterest,
      // WhatsApp ignorent ou rejettent les SVG → partage cassé. ~1600 vieux articles utilisent
      // encore .svg comme image, on remplace par le hero PNG du site jusqu'à régénération.
      images: [article.meta.image.endsWith('.svg') ? '/og-image.png' : article.meta.image],
      type: "article",
      publishedTime: article.meta.date,
    },
    twitter: {
      card: "summary_large_image",
      title: article.meta.title,
      description: article.meta.description,
      images: [article.meta.image.endsWith('.svg') ? '/og-image.png' : article.meta.image],
    },
    // Les anciennes offres restent accessibles afin de ne pas créer de liens
    // morts, mais elles ne doivent pas encombrer l'index Google. Les liens
    // restent suivis pour préserver le maillage vers les contenus actifs.
    ...(shouldNoIndex && {
      robots: { index: false, follow: true },
    }),
  };
}

const categoryConfig: Record<string, { label: string; emoji: string }> = {
  "bon-plan":        { label: "Bon Plan",     emoji: "🏷️" },
  "bon-plan-beaute": { label: "Bon Plan",     emoji: "🏷️" },
  "test-gratuit":    { label: "Test Gratuit", emoji: "🎁" },
  "test-avis":       { label: "Test & Avis",  emoji: "🧪" },
  "test-produit":    { label: "Test Produit", emoji: "🧪" },
  "comparatif":      { label: "Comparatif",   emoji: "⚖️" },
  "concours":        { label: "Concours",     emoji: "🏆" },
  "code-promo":      { label: "Code Promo",   emoji: "🎟️" },
  "box-beaute":      { label: "Box Beauté",   emoji: "💄" },
  "beaute":            { label: "Beauté",               emoji: "✨" },
  "selection":         { label: "Beauté",               emoji: "✨" },
  "calendrier-avent":  { label: "Calendrier de l'Avent", emoji: "🎄" },
};

export default async function ArticlePage({ params }: PageProps) {
  const { slug } = await params;
  const isSonicareGuide = slug === "bon-plan-amazon-philips-sonicare-ventes-flash-printemps-2026";
  const isAdoptMiniGuide = slug === "adopt-top-10-parfums-moins-10-euros-2026";
  const isRicaudNightGuide = slug === "routine-soir-dr-pierre-ricaud-soins-visage-promo-mai-2026";
  const article = getArticleBySlug(slug);
  if (!article) notFound();

  const guide = article.meta.guide;
  const isExpired = isEffectivelyExpired(article.meta);
  const deal = !isExpired ? article.meta.deal : undefined;
  const merchantTip = !isExpired && !guide && !deal && !article.meta.productHeading ? article.meta.merchantTip : undefined;
  const hasCuratedGuide = !!merchantTip || !!deal || !!guide || isSonicareGuide || isAdoptMiniGuide || isRicaudNightGuide;
  const archivedDeal = isExpired && article.meta.category === "bon-plan";
  const cat = archivedDeal ? { label: "Archives", emoji: "📁" } : categoryConfig[article.meta.category];
  const categoryHref = archivedDeal ? "/archives" :
    normalizeContentInternalUrl(`/categorie/${article.meta.category}`) || "/";
  // Le vrai lien affilié n'est PAS injecté dans le HTML : on renvoie /go/<alias-ou-slug>
  // et Cloudflare Function (functions/go/[slug].ts) fait le 302 vers la vraie destination.
  const rawAffiliate = article.meta.affiliateUrl || "";
  const affiliateRedirectSlug = article.meta.affiliateAlias || slug;
  const affiliateUrl = /^https?:\/\//i.test(rawAffiliate) ? `/go/${affiliateRedirectSlug}` : "#";
  // Filet de sécurité global : un lien principal collé en clair dans le Markdown
  // est remplacé avant rendu par la redirection interne. On couvre aussi la
  // variante Markdown où les esperluettes ont été échappées (`\&`).
  let articleContent = affiliateUrl !== "#" && rawAffiliate
    ? replaceExactAffiliateUrl(article.content, rawAffiliate, affiliateUrl)
    : article.content;
  // Les sélections multi-produits peuvent déclarer plusieurs destinations.
  // Chacune est remplacée côté serveur par /go/<alias> avant le rendu HTML.
  for (const link of article.meta.affiliateLinks || []) {
    const redirectUrl = `/go/${link.alias}`;
    articleContent = replaceExactAffiliateUrl(articleContent, link.url, redirectUrl);
  }
  const affiliateMerchant = getAffiliateMerchant(rawAffiliate);
  const affiliateLabel = article.meta.affiliateLabel || DEFAULT_OFFER_CTA;
  const multi = !!guide || multipleChoices(article.content, article.meta.supportAliases);
  const singleDeal = !isExpired && !guide && ["bon-plan", "box-beaute", "bon-plan-beaute"].includes(article.meta.category) && !isOfferExpired(article.meta);
  const techProduct = !isExpired && !guide && isTechArticle(article.meta) && !!(deal || article.meta.merchantTip && article.meta.price);
  // A single Amazon deal may also link to a comparison model in its body.
  const heading = !isExpired ? article.meta.productHeading ?? (singleDeal && deal
    ? { title: article.meta.title, detail: "", intro: article.meta.description, merchant: "Amazon" }
    : undefined) : undefined;
  const displayPrice = formatPriceLabel(article.meta.price)?.replace(/^à partir de\s+/i, "dès ");
  const recordedPrice = (techProduct || (singleDeal && !article.meta.amazonAsin)) && !deal && heading && !heading.title.includes("€")
    ? cents(displayPrice) : undefined;
  const qualifiedPrice = singleDeal && heading && !article.meta.amazonAsin && !recordedPrice && !heading.title.includes("€")
    ? titlePriceParts(displayPrice) : undefined;
  const liveHero = heading && article.meta.amazonHeading && article.meta.amazonAsin && !shouldHideAmazonPrice(slug) && affiliateUrl !== "#";
  if (heading && article.meta.amazonAsin) {
    // Older product tables also printed the technical ID in plain text.
    const id = article.meta.amazonAsin;
    articleContent = articleContent
      .replace(new RegExp("^\\|\\s*(?:Référence Amazon|ASIN)\\s*\\|\\s*"+id+"\\s*\\|[ \t]*$", "gmi"), "")
      .replaceAll(", référence " + id + " |", " |")
      .replaceAll("La référence " + id + " ", "Cette offre ")
      .replace(new RegExp("https?://[^\\s)]+|/go/[^\\s)]+|(?:,? ASIN *:? *)?"+id+"\\b", "gi"),
        match => /^(?:https?:|\/go\/)/i.test(match) ? match : "");
  }
  const terms = deal || guide || article.meta.hideOfferSummary ? undefined : purchaseTerms(article);
  const hideAutomaticCtas = article.meta.hideAutomaticCtas === true || multi;
  // Les programmes gratuits donnent priorité à la participation et aux conditions.
  const isFreebieCategory = article.meta.category === "concours" || article.meta.category === "test-gratuit";
  const boxComparisonMarker = "<!-- BOX_BEAUTY_COMPARISON -->";
  const boxComparisonSlugs = new Set([
    "meilleures-box-beaute-juin-2026-comparatif-biotyfull-glowria-prescription-lab-blissim-avantages",
  ]);
  const hasBoxComparison = boxComparisonSlugs.has(slug) && articleContent.includes(boxComparisonMarker);
  const [articleBeforeComparison, articleAfterComparison = ""] = hasBoxComparison
    ? articleContent.split(boxComparisonMarker, 2)
    : [articleContent, ""];
  const [articleIntroduction, articleMainFirst, articleMainRest] = splitArticleForAds(articleBeforeComparison);
  const introductionH2Count = countMarkdownH2(articleIntroduction);
  const mainFirstH2Count = countMarkdownH2(articleMainFirst);

  // Bandeau "post de + de 3 semaines" pour les contenus dont la disponibilité
  // change vite. Les bons plans n'en ont plus besoin : leur prix Amazon est
  // désormais actualisé séparément par l'API officielle.
  // Les offres Amazon reliées à un ASIN sont actualisées séparément et ne
  // reçoivent donc pas cet avertissement. Les concours et tests gratuits sont
  // volontairement exclus : leur durée
  // est fixée par le règlement, pas par leur ancienneté — ils reposent donc
  // uniquement sur `endDate` ou `expired`.
  // Référence = updated > date, donc une simple remontée fait disparaître le bandeau automatiquement.
  // "Maintenant" = date du build Cloudflare (le site est statique).
  const STALE_MESSAGES: Record<string, { title: string; cta: { label: string; href: string } }> = {
    "bon-plan":        { title: "Ce bon plan a plus de 3 semaines — le prix ou la disponibilité peuvent avoir changé", cta: { label: "offres vérifiées récemment", href: "/bons-plans-en-cours" } },
    "code-promo":       { title: "Ce post a plus de 3 semaines — le code promo n'est peut-être plus valable", cta: { label: "codes promo en cours", href: "/categorie/code-promo" } },
    "box-beaute":       { title: "Ce post a plus de 3 semaines — cette box n'est peut-être plus proposée",     cta: { label: "box du moment",         href: "/categorie/box-beaute" } },
    "calendrier-avent": { title: "Ce post a plus de 3 semaines — ce calendrier n'est peut-être plus en vente", cta: { label: "calendriers du moment",  href: "/categorie/calendrier-avent" } },
  };

  // Bandeau rouge "expired: true" — texte adapté à la catégorie (sinon générique "offre terminée").
  const EXPIRED_MESSAGES: Record<string, { title: string; cta: { label: string; href: string } }> = {
    "bon-plan":     { title: "Offre terminée",     cta: { label: "bons plans en cours",     href: "/categorie/bon-plan" } },
    "code-promo":   { title: "Offre terminée",   cta: { label: "codes promo en cours",    href: "/categorie/code-promo" } },
    "concours":     { title: "Ce concours est terminé",     cta: { label: "concours en cours",       href: "/categorie/concours" } },
    "test-gratuit": { title: "Ce test gratuit est terminé", cta: { label: "tests gratuits en cours", href: "/categorie/test-gratuit" } },
    "box-beaute":   { title: "Offre terminée",      cta: { label: "box du moment",           href: "/categorie/box-beaute" } },
  };
  const expiredMessage = EXPIRED_MESSAGES[article.meta.category] ?? { title: "Offre terminée", cta: { label: "offres en cours", href: "/" } };

  const STALE_DAYS = 21;
  const referenceDateStr = article.meta.updated || article.meta.date;
  const referenceMs = new Date(referenceDateStr + "T12:00:00").getTime();
  const staleMessage = STALE_MESSAGES[article.meta.category];
  const isStale = !isExpired
    && !article.meta.evergreen
    && !article.meta.amazonAsin
    && affiliateMerchant !== "Amazon"
    && staleMessage
    && (Date.now() - referenceMs) > STALE_DAYS * 24 * 60 * 60 * 1000;

  const giftLink = giftContext(article.meta, isEffectivelyExpired(article.meta));
  const relatedArticles = getRelatedArticles(slug, article.meta.category, 3, article.meta.tags);
  const relatedArticleSlugs = new Set(relatedArticles.map((related) => related.meta.slug));
  const affiliateRecommendations = getAffiliateRecommendations(
    slug,
    article.meta.category,
    article.meta.tags,
    3 + relatedArticles.length,
  )
    .filter((recommended) => !relatedArticleSlugs.has(recommended.meta.slug))
    .slice(0, 3);
  const { prev: prevArticle, next: nextArticle } = getPrevNextArticle(slug, article.meta.category);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.meta.title,
    description: article.meta.description,
    datePublished: article.meta.date,
    dateModified: article.meta.updated || article.meta.date,
    image: getStructuredImageUrl(article.meta.image),
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `https://bonsplansmania.fr/article/${slug}`,
    },
    author: {
      "@type": "Person",
      name: "Nathalie",
      url: "https://bonsplansmania.fr/qui-suis-je",
      jobTitle: "Fondatrice et rédactrice de Bons Plans Mania",
    },
    publisher: {
      "@type": "Organization",
      name: "Bons Plans Mania",
      url: "https://bonsplansmania.fr",
      logo: { "@type": "ImageObject", url: "https://bonsplansmania.fr/icon.svg" },
    },
  };

  // Schema Product pour les prix et les tests éditoriaux (rich snippets Google).
  // Les notes ne sont balisées comme Review que dans les catégories éditoriales :
  // cela exclut les campagnes de tests gratuits qui ne constituent pas un avis rédigé.
  // Une note éditoriale unique est une Review, pas un AggregateRating.
  //
  // availability : bascule OutOfStock si expired ou catégorie expirée. Sinon Google flag "misleading"
  // quand un deal terminé est encore annoncé InStock.
  const priceAmount = extractPriceAmount(article.meta.price);
  const cleanPrice = priceAmount !== undefined ? String(priceAmount) : null;
  const productName = (article.meta.seoTitle ?? article.meta.title).slice(0, 150);
  const productAvailability = (isExpired || isStale)
    ? "https://schema.org/OutOfStock"
    : "https://schema.org/InStock";
  const editorialRating = typeof article.meta.rating === "number"
    && article.meta.rating >= 1
    && article.meta.rating <= 5
    && ["test-avis", "test-produit"].includes(article.meta.category)
      ? article.meta.rating
      : null;
  const productReviewJsonLd = editorialRating !== null ? {
    "@type": "Review",
    name: `Avis de Bons Plans Mania sur ${productName}`,
    reviewBody: article.meta.description,
    datePublished: article.meta.updated || article.meta.date,
    author: {
      "@type": "Person",
      name: "Nathalie",
      url: "https://bonsplansmania.fr/qui-suis-je",
    },
    reviewRating: {
      "@type": "Rating",
      ratingValue: editorialRating,
      bestRating: 5,
      worstRating: 1,
    },
  } : null;
  const productOfferJsonLd = cleanPrice && affiliateUrl !== "#" ? {
      "@type": "Offer",
      url: `https://bonsplansmania.fr/article/${slug}`,
      price: cleanPrice,
      priceCurrency: "EUR",
      availability: productAvailability,
  } : null;
  const productJsonLd = canDescribeProduct(article.meta) && (productOfferJsonLd || productReviewJsonLd) ? {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `https://bonsplansmania.fr/article/${slug}#product`,
    name: productName,
    description: article.meta.description,
    image: getStructuredImageUrl(article.meta.image),
    ...(productOfferJsonLd ? { offers: productOfferJsonLd } : {}),
    ...(productReviewJsonLd ? { review: productReviewJsonLd } : {}),
  } : null;

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Accueil", item: "https://bonsplansmania.fr" },
      { "@type": "ListItem", position: 2, name: cat?.label ?? article.meta.category, item: `https://bonsplansmania.fr${categoryHref}` },
      { "@type": "ListItem", position: 3, name: article.meta.title },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      {productJsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }} />}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <Header activePage="/blog" />

      {article.meta.contest ? <ContestDetail x={article.meta.contest} url={affiliateUrl}
        html={renderMarkdown(articleContent.replace(/<DealButton\b[^>]*>([\s\S]*?)<\/DealButton>/gi,(link,label)=>affiliateUrl==="#"||/règlement|modalités/i.test(label)?link:""))}
        others={getArticlesByCategory("concours").flatMap(({meta})=>meta.contest?.end && meta.slug!==slug?[meta.contest]:[]).sort((a,b)=>Number(b.types.some(t=>article.meta.contest?.types.includes(t)))-Number(a.types.some(t=>article.meta.contest?.types.includes(t)))).slice(0,12)} /> : article.meta.campaign ? <TestDetail x={article.meta.campaign} url={affiliateUrl}
        html={renderMarkdown(affiliateUrl === "#" ? articleContent : articleContent.replace(/<DealButton\b[^>]*>[\s\S]*?<\/DealButton>/gi,""))}
        others={getArticlesByCategory("test-gratuit").flatMap(({meta})=>meta.campaign?.end && meta.slug!==slug && meta.campaign.kind==="Test produit" ? [meta.campaign] : []).sort((a,b)=>Number(b.u===article.meta.campaign?.u)-Number(a.u===article.meta.campaign?.u)).slice(0,9)} /> : <>
      <main className={guide?.comparisonModel === "beurer" ? "article-page " + comparisonStyles.beurerPage : "article-page"}>
        <div className="container">
          <nav className="breadcrumbs">
            <a href="/">Accueil</a>
            <ChevronRight size={12} style={{ margin: "0 4px", opacity: 0.5 }} />
            <a href={categoryHref}>{cat?.emoji} {cat?.label ?? article.meta.category}</a>
            <ChevronRight size={12} style={{ margin: "0 4px", opacity: 0.5 }} />
            <span>{heading?.title || article.meta.title}</span>
          </nav>

          <article
            className="article" style={heading || deal || merchantTip ?{maxWidth:1136}:undefined}
            data-content-category={article.meta.category}
            data-content-kind={isFreebieCategory ? "audience" : "commercial"}
            data-content-title={article.meta.title}
            data-affiliate-merchant={affiliateMerchant}
          >
            {isStale && staleMessage && (
              <aside role="note" style={{ background: "#FFF7ED", border: "1px solid #FDBA74", borderRadius: "12px", padding: "16px 20px", marginBottom: "20px" }}>
                <p style={{ margin: 0, fontWeight: 700, color: "#9A3412" }}>{staleMessage.title}</p>
                <p style={{ margin: "6px 0 0" }}>
                  Consultez nos <a href={staleMessage.cta.href} style={{ textDecoration: "underline", fontWeight: 600 }}>{staleMessage.cta.label}</a>.
                </p>
              </aside>
            )}
            {isExpired && (
              <div style={{ background: "#FEE2E2", border: "2px solid #F87171", borderRadius: "12px", padding: "16px 20px", marginBottom: "20px", textAlign: "center" }}>
                <p style={{ margin: 0, fontWeight: 700, fontSize: "1.05rem", color: "#B91C1C" }}>
                  {expiredMessage.title}
                </p>
                <p style={{ margin: "6px 0 0", fontSize: "0.88rem", color: "#DC2626" }}>
                  {article.meta.endDate && (
                    <>Fin le {formatArchiveDate(article.meta.endDate)}. </>
                  )}
                  Cette offre n'est plus disponible. Découvrez nos <a href={expiredMessage.cta.href} style={{ color: "#B91C1C", textDecoration: "underline", fontWeight: 600 }}>{expiredMessage.cta.label}</a>
                  {article.meta.category === "concours" && (
                    <> ou consultez les <a href="/archives/concours" style={{ color: "#B91C1C", textDecoration: "underline", fontWeight: 600 }}>archives des concours</a></>
                  )}
                  {(article.meta.category === "bon-plan" || article.meta.category === "box-beaute") && (
                    <> ou consultez les <a href="/archives/bons-plans" style={{ color: "#B91C1C", textDecoration: "underline", fontWeight: 600 }}>archives des bons plans</a></>
                  )}
                  {article.meta.category === "test-gratuit" && (
                    <> ou consultez les <a href="/archives/tests-produits" style={{ color: "#B91C1C", textDecoration: "underline", fontWeight: 600 }}>archives des tests gratuits</a></>
                  )}.
                </p>
              </div>
            )}
            {merchantTip ? <>
              <div className={offerStyles.wrap}>
                <section className={offerStyles.hero}>
                  <div className={offerStyles.pic}>
                    <Image src={article.meta.image} alt={article.meta.imageAlt || article.meta.title}
                      fill sizes="(max-width:760px) 90vw, 420px" style={{objectFit:"contain"}} priority />
                  </div>
                  <div className={offerStyles.info}>
                    <b>{article.meta.merchant} · <ArticleDateLabel date={article.meta.date} updated={article.meta.updated} format="long" showUpdated /></b>
                    <h1>{article.meta.title}</h1>
                    <p>{article.meta.description}</p>
                    {article.meta.price && <>
                      <Price price={cents(article.meta.price)} before={article.meta.referenceLabel ? cents(article.meta.prix_origine) : undefined}
                        basis={article.meta.referenceLabel || ""} />
                      <small>{[article.meta.seller, article.meta.variant, article.meta.deliveryPrice].filter(Boolean).join(" · ")}</small>
                    </>}
                    {affiliateUrl !== "#" && !article.meta.hideHeaderCta && !article.meta.hideAutomaticCtas &&
                      <a href={affiliateUrl} className={offerStyles.cta} target="_blank" rel="nofollow sponsored noopener"
                        data-affiliate-position="article_header" data-affiliate-merchant={affiliateMerchant}
                        data-affiliate-offer={article.meta.title}>{affiliateLabel} ↗</a>}
                  </div>
                </section>
                <aside className={offerStyles.tip}><strong>Le conseil de Nathalie</strong> {merchantTip}</aside>
              </div>
              <div className="article-content" id="selection" dangerouslySetInnerHTML={{__html:renderMarkdown(articleContent)}} />
            </> : deal ? <>
<DealPilot heading={heading} priceInTitle={techProduct || singleDeal || deal?.priceInTitle} initial={Date.now()} deal={deal} title={article.meta.title} description={article.meta.description} image={article.meta.image} alt={article.meta.imageAlt} asin={article.meta.amazonAsin} alias={article.meta.affiliateAlias||slug} merchant={article.meta.merchant||""}/>
<div className="article-content" dangerouslySetInnerHTML={{__html:renderMarkdown(heading ? articleContent : article.content)}}/>
</> : <>
            {heading ? <DealPilot heading={heading} qualifiedPrice={qualifiedPrice} priceInTitle={singleDeal && !!liveHero} recordedPrice={recordedPrice} initial={Date.now()} title={article.meta.title}
              description={article.meta.description} image={article.meta.image} alt={article.meta.imageAlt}
              asin={article.meta.amazonAsin} alias={affiliateRedirectSlug} merchant={heading.merchant} merchantTip={article.meta.merchantTip}
              terms={terms || undefined} seller={article.meta.seller} shipping={article.meta.deliveryPrice}>
              {liveHero ? null : !article.meta.amazonHeading ? <>
                {qualifiedPrice ? null : displayPrice && /^[\d\s,.]+€$/.test(displayPrice) && cents(displayPrice)
                  ? <Price comparisonOnly={!!recordedPrice} price={cents(displayPrice)} before={article.meta.referenceLabel ? cents(formatPriceLabel(article.meta.prix_origine)) : undefined}
                      basis={article.meta.referenceLabel || ""} />
                  : <div className={offerStyles.price}>{displayPrice || "Prix à vérifier"}</div>}
                {!article.meta.hideOfferDate && <small><ArticleDateLabel date={article.meta.date} updated={article.meta.updated} format="long" showUpdated /></small>}
                {affiliateUrl !== "#" && !hideAutomaticCtas && !article.meta.hideHeaderCta && !/indisponible|rupture/i.test(displayPrice || "") &&
                  <a href={affiliateUrl} className={offerStyles.cta} target="_blank" rel="nofollow sponsored noopener"
                    data-affiliate-position="article_header" data-affiliate-merchant={affiliateMerchant}
                    data-affiliate-offer={article.meta.title}>{article.meta.affiliateLabel || "Voir chez " + heading.merchant} ↗</a>}
              </> : <>
                {article.meta.price && !terms && <div className={offerStyles.price}><AmazonOfferText mode="price" price={article.meta.price} oldPrice={article.meta.prix_origine} referenceLabel={article.meta.referenceLabel} /></div>}
                {affiliateUrl !== "#" && !hideAutomaticCtas && !article.meta.hideHeaderCta &&
                  <a href={affiliateUrl} className={offerStyles.cta} rel="nofollow sponsored noopener" target="_blank" data-affiliate-position="article_header">{affiliateLabel} ↗</a>}
              </>}
            </DealPilot> : <><div className="article-header">
              <div className="article-meta-top">
                <span className={`pill pill-${archivedDeal ? "archives" : article.meta.category}`}>{cat?.emoji} {cat?.label}</span>
                <ArticleDateLabel
                  date={article.meta.date}
                  updated={article.meta.updated}
                  format="long"
                  showUpdated
                />
                <span style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                  <Clock size={13} /> {article.meta.readingTime}
                </span>
              </div>

              <h1>{slug===wheyExample ? "Prozis Whey Prime Isolate + Creatine 907 g, exemple de panier du 13 décembre 2026" : <AmazonOfferText asin={!isExpired && !shouldHideAmazonPrice(slug) && canUseLiveAmazonTitle(article.meta.category, `${article.meta.title} ${article.meta.description} ${slug}`) ? article.meta.amazonAsin : undefined} title={article.meta.title} />}</h1>
              <p className="article-subtitle">{article.meta.description}</p>

              {!isExpired && !!article.meta.promoOfferIds?.length && (
                <OfferGrid compact offers={CODE_PROMO_OFFERS.filter(offer => article.meta.promoOfferIds?.includes(offer.id))} />
              )}
              {!isExpired && slug === wheyExample && <OfferCodes />}
              {!isExpired && terms && slug !== wheyExample && <p><strong>{terms}</strong> · Voir les conditions ci-dessous</p>}
              {article.meta.price && !isExpired && !article.meta.hideOfferSummary && <p>{[article.meta.merchant,article.meta.seller,article.meta.variant].filter(Boolean).join(" · ")} · Livraison {article.meta.deliveryPrice || "à vérifier"}</p>}
              {(article.meta.rating || article.meta.price || (affiliateUrl !== "#" && !isFreebieCategory && !article.meta.hideHeaderCta && !hideAutomaticCtas)) && (
                <div className="article-rating-bar">
                  {article.meta.rating && (
                    <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                      <span style={{ display: "flex", gap: "2px", color: "var(--accent)" }}>
                        {Array.from({ length: Math.round(article.meta.rating) }, (_, i) => (
                          <Star key={i} size={16} fill="currentColor" />
                        ))}
                      </span>
                      <strong>{article.meta.rating}/5</strong>
                    </div>
                  )}
                  {(!terms || pricedBoxOffers.has(slug)) && article.meta.price && (
                    <span className="article-price-group">
                      <span className="article-price-current"><AmazonOfferText mode="price" asin={!isExpired && !shouldHideAmazonPrice(slug) && canUseLiveAmazonTitle(article.meta.category, `${article.meta.title} ${article.meta.description} ${slug}`) ? article.meta.amazonAsin : undefined} price={article.meta.price} oldPrice={article.meta.prix_origine} referenceLabel={article.meta.referenceLabel} /></span>
                    </span>
                  )}
                  {affiliateUrl !== "#" && !isFreebieCategory && !isExpired && !article.meta.hideHeaderCta && !hideAutomaticCtas && (
                    <a
                      href={affiliateUrl}
                      className="btn btn-primary btn-sm article-primary-cta"
                      target="_blank"
                      rel="nofollow sponsored noopener"
                      data-affiliate-position="article_header"
                      data-affiliate-merchant={affiliateMerchant}
                      data-affiliate-offer={article.meta.title}
                    >
                      {affiliateLabel} <ExternalLink size={13} />
                    </a>
                  )}
                </div>
              )}
            </div>

            <div className="ad-mobile-only" style={{ display: "none" }}>
              <AdBlock collapseWhenEmpty />
            </div>

            {!hasCuratedGuide && <div className="article-hero-image">
              {article.meta.amazonAsin ? (
                <AmazonProductImage
                  asin={article.meta.amazonAsin}
                  fallbackSrc={article.meta.image.toLowerCase().endsWith(".svg") ? "/images/articles/_placeholder-bonsplansmania-beige.png" : article.meta.image}
                  alt={article.meta.imageAlt}
                  objectFit="contain"
                  padding="0px"
                  sizes="(max-width: 768px) 100vw, 800px"
                  priority
                />
              ) : (
                <Image src={article.meta.image.toLowerCase().endsWith(".svg") ? "/images/articles/_placeholder-bonsplansmania-beige.png" : article.meta.image} alt={article.meta.imageAlt} fill sizes="(max-width: 768px) 100vw, 800px" style={{ objectFit: "contain" }} priority />
              )}
            </div>}

            {article.meta.amazonAsin && !shouldHideAmazonPrice(slug) && affiliateUrl !== "#" && !isExpired && (
              <AmazonLiveOffer asin={article.meta.amazonAsin} affiliateUrl={affiliateUrl} />
            )}


            </>}
            <div className="article-content" id={multi?"selection":undefined} style={{scrollMarginTop:120}}>
              {guide ? <>
                <GiftComparison guide={guide} expired={isExpired} />
                <div dangerouslySetInnerHTML={{ __html: renderMarkdown(articleContent) }} />
              </> : isSonicareGuide ? <SonicareGuide /> : isAdoptMiniGuide ? <AdoptMiniGuide /> : isRicaudNightGuide ? <RicaudNightGuide /> : <>
              {articleIntroduction && (
                <div dangerouslySetInnerHTML={{ __html: renderMarkdown(articleIntroduction, affiliateUrl !== "#" && !isFreebieCategory && !isExpired && !hideAutomaticCtas ? affiliateUrl : undefined, affiliateUrl !== "#" && !isFreebieCategory && !isExpired && !hideAutomaticCtas ? affiliateLabel : undefined, article.meta.image) }} />
              )}
              <AdBlock format="in-article" collapseWhenEmpty />
              {articleMainFirst && (
                <div dangerouslySetInnerHTML={{ __html: renderMarkdown(articleMainFirst, affiliateUrl !== "#" && !isFreebieCategory && !isExpired && !hideAutomaticCtas ? affiliateUrl : undefined, affiliateUrl !== "#" && !isFreebieCategory && !isExpired && !hideAutomaticCtas ? affiliateLabel : undefined, article.meta.image, introductionH2Count) }} />
              )}
              {articleMainRest && (
                <>
                  <AdBlock format="in-article" collapseWhenEmpty />
                  <div dangerouslySetInnerHTML={{ __html: renderMarkdown(articleMainRest, affiliateUrl !== "#" && !isFreebieCategory && !isExpired && !hideAutomaticCtas ? affiliateUrl : undefined, affiliateUrl !== "#" && !isFreebieCategory && !isExpired && !hideAutomaticCtas ? affiliateLabel : undefined, article.meta.image, introductionH2Count + mainFirstH2Count) }} />
                </>
              )}
              {hasBoxComparison && <BoxBeautyComparison />}
              {hasBoxComparison && (
                <div dangerouslySetInnerHTML={{ __html: renderMarkdown(articleAfterComparison, affiliateUrl !== "#" && !isFreebieCategory && !isExpired && !hideAutomaticCtas ? affiliateUrl : undefined, affiliateUrl !== "#" && !isFreebieCategory && !isExpired && !hideAutomaticCtas ? affiliateLabel : undefined) }} />
              )}
              </>}
            </div>
            </>}
            {/* CTA principal juste après la réponse éditoriale, avant les commentaires et les recommandations. */}
            {!hasCuratedGuide && !hideAutomaticCtas && affiliateUrl !== "#" && !isExpired && (
              <div className="article-final-cta">
                <p>Profiter de cette offre</p>
                <a
                  href={affiliateUrl}
                  className="btn btn-primary"
                  target="_blank"
                  rel="nofollow sponsored noopener"
                  data-affiliate-position="article_after_content"
                  data-affiliate-merchant={affiliateMerchant}
                  data-affiliate-offer={article.meta.title}
                >
                  {affiliateLabel} <ExternalLink size={15} />
                </a>
              </div>
            )}

            {giftLink && <aside className="gift-context-link" style={{margin:'24px 0',padding:'22px',background:'#fff7ef',borderRadius:'18px',border:'1px solid #eadce2'}}><p style={{fontWeight:700,margin:'0 0 8px'}}>À qui voulez-vous faire plaisir ?</p><p>Retrouvez des idées selon ses goûts et votre budget, puis préparez votre liste personnelle.</p><a href={giftLink.href}>{giftLink.label} dans La Fabrique à Cadeaux →</a></aside>}
            <NewsletterInline />

            <AdBlock collapseWhenEmpty />

            {/* Articles connexes AVANT la CTA affilié : si le visiteur ne clique pas sur l'affilié,
                il doit voir 3 autres articles pertinents avant d'envisager de quitter le site.
                Position-clé pour réduire le bounce rate (mesuré ~100% au 3 juin 2026). */}
            {!hasCuratedGuide && relatedArticles.length > 0 && <LiveRelatedArticles
              sourceSlug={slug}
              initialSlugs={relatedArticles.map(article => article.meta.slug)}
              excludedSlugs={affiliateRecommendations.map(article => article.meta.slug)}
              categories={Object.fromEntries(Object.entries(categoryConfig).map(([key, value]) => [key, { emoji: value.emoji, label: value.label }]))}
            />}

            {!hasCuratedGuide && slug !== "comparatif-meilleurs-robots-aspirateurs-laveurs-amazon-2026" && affiliateRecommendations.length >= 3 && (
              <section className="similar-products" style={{ margin: "32px 0" }}>
                <h2 style={{ fontSize: "1.4rem", marginBottom: "6px" }}>
                  {isFreebieCategory ? "Bons plans à découvrir" : "Produits similaires"}
                </h2>
                <p style={{ margin: "0 0 16px", color: "var(--text-muted, #6b7280)", fontSize: "0.88rem" }}>
                  Une sélection proche de cet article, avec nos liens partenaires.
                </p>
                <div className="articles-grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "12px" }}>
                  {affiliateRecommendations.map((recommended) => (
                    <a
                      key={recommended.meta.slug}
                      href={/^https?:\/\//i.test(recommended.meta.affiliateUrl || "")
                        ? `/go/${recommended.meta.affiliateAlias || recommended.meta.slug}`
                        : `/article/${recommended.meta.slug}`}
                      target="_blank"
                      rel="nofollow sponsored noopener"
                      data-affiliate-position="similar_products"
                      className="card"
                      style={{ textDecoration: "none" }}
                    >
                      <div style={{ position: "relative", height: "140px", overflow: "hidden" }}>
                        <Image src={recommended.meta.image.toLowerCase().endsWith(".svg") ? "/images/articles/_placeholder-bonsplansmania-beige.png" : recommended.meta.image} alt={recommended.meta.imageAlt} fill style={{ objectFit: "cover" }} sizes="25vw" />
                      </div>
                      <div className="card-body" style={{ padding: "12px" }}>
                        <h3 className="card-title" style={{ fontSize: "0.92rem", lineHeight: 1.3, margin: 0 }}>{recommended.meta.productHeading ? <ProductCardTitle heading={recommended.meta.productHeading} price={priceInRelatedTitle(recommended.meta) ? recommended.meta.price : undefined} /> : recommended.meta.title}</h3>
                        {recommended.meta.price && !priceInRelatedTitle(recommended.meta) && (
                          <strong style={{ display: "block", marginTop: "8px", fontSize: "0.9rem", color: "var(--foreground)" }}>
                            {recommended.meta.price}
                          </strong>
                        )}
                        <span style={{ display: "inline-block", marginTop: "10px", color: "var(--primary)", fontWeight: 700, fontSize: "0.82rem" }}>
                          {recommended.meta.affiliateLabel || DEFAULT_OFFER_CTA} →
                        </span>
                      </div>
                    </a>
                  ))}
                </div>
              </section>
            )}

          </article>

          {/* CTA cashback iGraal sur articles concours uniquement (profil concouriste = profil cashback) */}
          {article.meta.category === "concours" && <IgraalConcoursCTA />}

          {/* Navigation séquentielle prev/next dans la même catégorie — renforce le maillage SEO chronologique */}
          {(prevArticle || nextArticle) && (
            <nav aria-label="Navigation entre articles" style={{ margin: "32px 0", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
              {prevArticle ? (
                <a href={`/article/${prevArticle.meta.slug}`} style={{ display: "block", padding: "16px", background: "white", border: "1px solid var(--border, #e5e7eb)", borderRadius: "12px", textDecoration: "none", color: "inherit" }}>
                  <div style={{ fontSize: "0.78rem", color: "var(--muted-foreground, #6b7280)", marginBottom: "6px" }}>← Article précédent</div>
                  <div style={{ fontSize: "0.95rem", fontWeight: 600, lineHeight: 1.4 }}>{prevArticle.meta.title}</div>
                </a>
              ) : <div />}
              {nextArticle ? (
                <a href={`/article/${nextArticle.meta.slug}`} style={{ display: "block", padding: "16px", background: "white", border: "1px solid var(--border, #e5e7eb)", borderRadius: "12px", textDecoration: "none", color: "inherit", textAlign: "right" }}>
                  <div style={{ fontSize: "0.78rem", color: "var(--muted-foreground, #6b7280)", marginBottom: "6px" }}>Article suivant →</div>
                  <div style={{ fontSize: "0.95rem", fontWeight: 600, lineHeight: 1.4 }}>{nextArticle.meta.title}</div>
                </a>
              ) : <div />}
            </nav>
          )}

          {/* Section "A lire aussi" déplacée plus haut (avant la CTA affilié) pour réduire le bounce rate. */}

          {/* Navigation par catégorie pour maillage interne */}
          <nav style={{ margin: "40px 0", padding: "24px", background: "var(--muted, #f3f4f6)", borderRadius: "16px" }}>
            <h3 style={{ fontSize: "1rem", marginBottom: "12px" }}>Explorer par catégorie</h3>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
              {[
                { slug: "bon-plan", label: "Bons Plans", emoji: "🏷️" },
                { slug: "test-gratuit", label: "Tests Gratuits", emoji: "🎁" },
                { slug: "concours", label: "Concours", emoji: "🏆" },
                { slug: "box-beaute", label: "Box Beauté", emoji: "💄" },
                { slug: "code-promo", label: "Codes Promo", emoji: "🎟️" },
                { slug: "beaute", label: "Beauté", emoji: "✨" },
              ].filter(c => c.slug !== article.meta.category).map(({ slug: catSlug, label, emoji }) => (
                <a key={catSlug} href={`/categorie/${catSlug}`}
                  style={{ padding: "6px 14px", borderRadius: "999px", background: "white", fontSize: "0.82rem", color: "var(--text, #374151)", textDecoration: "none", fontWeight: 500, border: "1px solid var(--border, #e5e7eb)" }}>
                  {emoji} {label}
                </a>
              ))}
            </div>
          </nav>

          {/* Éléments secondaires : like, partage, disclaimer, tags */}
          <div style={{ maxWidth: "780px", margin: "0 auto" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap", margin: "32px 0 16px" }}>
              <span style={{ fontSize: "0.85rem", color: "var(--text-muted, #6b7280)" }}>Partager :</span>
              {[
                { href: `https://wa.me/?text=${encodeURIComponent(article.meta.title + " - https://bonsplansmania.fr/article/" + slug)}`, label: "WhatsApp", bg: "#25d366", color: "white" },
                { href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent("https://bonsplansmania.fr/article/" + slug)}`, label: "Facebook", bg: "#1877f2", color: "white" },
                { href: `https://pinterest.com/pin/create/button/?url=${encodeURIComponent("https://bonsplansmania.fr/article/" + slug)}&description=${encodeURIComponent(article.meta.title)}`, label: "Pinterest", bg: "#e60023", color: "white" },
                { href: `https://twitter.com/intent/tweet?text=${encodeURIComponent(article.meta.title)}&url=${encodeURIComponent("https://bonsplansmania.fr/article/" + slug)}`, label: "X", bg: "#000", color: "white" },
              ].map(({ href, label, bg, color }) => (
                <a key={label} href={href} target="_blank" rel="noopener noreferrer" style={{ padding: "6px 14px", borderRadius: "999px", background: bg, color, fontSize: "0.82rem", fontWeight: 600, textDecoration: "none" }}>
                  {label}
                </a>
              ))}
            </div>

            <div className="affiliate-disclaimer">
              <p style={{ display: "flex", alignItems: "flex-start", gap: "8px", fontSize: "0.82rem" }}>
                <Scale size={14} style={{ flexShrink: 0, marginTop: "2px" }} />
                <span>
                  <strong>Transparence :</strong> Certains liens de cet article sont des liens affiliés.
                  Si vous passez commande via ces liens, nous recevons une petite commission sans surcoût pour vous.
                  Cela nous aide à continuer à dénicher les meilleures offres gratuitement.{" "}
                  <Heart size={12} style={{ display: "inline", color: "var(--primary)" }} />
                </span>
              </p>
            </div>

            {article.meta.tags.length > 0 && (
              <div style={{ margin: "24px 0", display: "flex", flexWrap: "wrap", gap: "8px", alignItems: "center" }}>
                <span style={{ fontSize: "0.82rem", color: "var(--text-muted, #6b7280)", fontWeight: 600 }}>Tags :</span>
                {article.meta.tags.map((tag) => {
                  const tagSlug = slugifyTag(tag);
                  const style = { padding: "4px 12px", borderRadius: "999px", background: "var(--muted, #f3f4f6)", fontSize: "0.78rem", color: "var(--text, #374151)", textDecoration: "none", fontWeight: 500 };
                  return staticTagSlugs.has(tagSlug) ? (
                    <a key={tag} href={`/marque/${tagSlug}`} style={style}>{tag}</a>
                  ) : (
                    <span key={tag} style={style}>{tag}</span>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* CTA sticky mobile (priorité au CTA affilié quand il existe) */}
      {multi && !isExpired && <div className="sticky-cta-mobile"><a href="#selection" className="btn btn-primary">Voir la sélection</a></div>}
      {!hasCuratedGuide && !hideAutomaticCtas && (affiliateUrl !== "#" && !isExpired ? (
        <div className="sticky-cta-mobile">
          <a
            href={affiliateUrl}
            className="btn btn-primary"
            target="_blank"
            rel="nofollow sponsored noopener"
            data-affiliate-position="mobile_sticky"
            data-affiliate-merchant={affiliateMerchant}
            data-affiliate-offer={article.meta.title}
            style={{ width: "100%", justifyContent: "center", padding: "14px 24px", fontSize: "1rem", ...(heading ? {background:"#822c45",color:"white"} : {}) }}
          >
            {affiliateLabel} <ExternalLink size={15} />
          </a>
        </div>
      ) : (
        /* Aucun bouton affilié à afficher sur mobile. */
        <StickyAdMobile />
      ))}

      </>}
      <footer className="footer">
        <div className="container">
          <div className="footer-bottom">
            <p>© {new Date().getFullYear()} BonsPlansMania — Certains liens sont des liens affiliés.</p>
          </div>
        </div>
      </footer>
    </>
  );
}

function splitArticleForAds(content: string): [string, string, string] {
  const headings = Array.from(content.matchAll(/^##\s+.+$/gm));

  if (headings.length === 0) {
    const firstBreak = content.search(/\n\s*\n/);
    return firstBreak > 0
      ? [content.slice(0, firstBreak), content.slice(firstBreak), ""]
      : [content, "", ""];
  }

  const introductionEnd = headings[0].index ?? 0;
  const secondAdHeading = headings.length >= 3
    ? headings[Math.max(2, Math.floor(headings.length / 2))]
    : undefined;
  const secondAdIndex = secondAdHeading?.index ?? content.length;

  return [
    content.slice(0, introductionEnd).trim(),
    content.slice(introductionEnd, secondAdIndex).trim(),
    secondAdHeading ? content.slice(secondAdIndex).trim() : "",
  ];
}

function countMarkdownH2(content: string): number {
  return Array.from(content.matchAll(/^##\s+.+$/gm)).length;
}

function renderMarkdown(content: string, affiliateUrl?: string, affiliateLabel?: string, heroImage?: string, h2Offset = 0): string {
  // Supprime la 1ère image du MDX si elle correspond à l'image de mise en avant (évite le doublon avec la hero)
  let cleaned = content;
  if (heroImage) {
    const escaped = heroImage.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const heroImgRegex = new RegExp(`^!\\[[^\\]]*\\]\\(${escaped}\\)\\s*$`, "m");
    cleaned = cleaned.replace(heroImgRegex, "");
  }
  const lines = cleaned.split("\n");
  const out: string[] = [];
  let inTable = false;
  let inProduct = false;
  let inBlockquote = false;
  let productData: Record<string, string> = {};
  let h2Count = h2Offset;

  for (const rawLine of lines) {
    const line = rawLine.trim();

    // Product card block: :::product ... :::
    if (line === ":::product") {
      inProduct = true;
      productData = {};
      continue;
    }
    if (inProduct && line === ":::") {
      // Render product card
      const name = productData.name || "";
      const price = productData.price || "";
      const oldPrice = productData.oldPrice || "";
      const url = productData.url || affiliateUrl || "#";
      const label = productData.label || DEFAULT_OFFER_CTA;
      const badge = productData.badge || "";
      const desc = productData.desc || "";
      const rating = productData.rating || "";

      let ratingHtml = "";
      if (rating) {
        const stars = Math.round(parseFloat(rating));
        ratingHtml = `<div class="product-card-rating"><span class="product-card-stars">${"★".repeat(stars)}${"☆".repeat(5 - stars)}</span> <strong>${rating}/5</strong></div>`;
      }

      out.push(`<div class="product-card">${badge ? `<span class="product-card-badge">${badge}</span>` : ""}<div class="product-card-info"><strong class="product-card-name">${fmt(name)}</strong>${desc ? `<p class="product-card-desc">${fmt(desc)}</p>` : ""}${ratingHtml}</div><div class="product-card-action">${oldPrice ? `<span class="product-card-old-price">${oldPrice}</span>` : ""}${price ? `<span class="product-card-price">${price}</span>` : ""}<a href="${url}" class="btn btn-primary btn-sm" target="_blank" rel="nofollow sponsored noopener">${label} <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg></a></div></div>`);
      inProduct = false;
      continue;
    }
    if (inProduct) {
      const match = line.match(/^(\w+):\s*(.+)$/);
      if (match) productData[match[1]] = match[2];
      continue;
    }

    if (line.startsWith("|") && line.endsWith("|")) {
      if (/^\|[\s\-:|]+\|$/.test(line) && !line.replace(/[\s|:\-]/g, "")) continue;
      if (!inTable) {
        out.push('<div class="table-wrapper"><table class="comparison-table"><thead><tr>');
        const cells = line.split("|").filter(Boolean).map(c => `<th>${fmt(c.trim())}</th>`);
        out.push(cells.join(""), "</tr></thead><tbody>");
        inTable = true;
        continue;
      }
      const cells = line.split("|").filter(Boolean).map(c => `<td>${fmt(c.trim())}</td>`);
      out.push("<tr>", ...cells, "</tr>");
      continue;
    }
    if (inTable) { out.push("</tbody></table></div>"); inTable = false; }

    // Blockquote block: consecutive lines starting with "> ". Used for customer reviews boxes.
    if (line.startsWith(">")) {
      if (!inBlockquote) {
        out.push('<blockquote class="reviews-box" style="background:#fff7ed;border-left:4px solid #f97316;border-radius:8px;padding:18px 22px;margin:28px 0;color:#374151;font-style:normal">');
        inBlockquote = true;
      }
      const quoteContent = line.replace(/^>\s?/, "").trim();
      if (quoteContent) {
        out.push(`<p style="margin:0 0 12px;line-height:1.6">${quoteContent}</p>`);
      }
      continue;
    }
    if (inBlockquote) { out.push("</blockquote>"); inBlockquote = false; }

    out.push(line);
  }
  if (inTable) out.push("</tbody></table></div>");
  if (inBlockquote) out.push("</blockquote>");

  let html = out.join("\n");
  // MDX is rendered as HTML here: turn editorial DealButton tags into real links.
  html = html.replace(/<DealButton\s+href="(\/go\/[a-z0-9-]+)"\s*>([\s\S]*?)<\/DealButton>/g,
    (_match, url, label) => `<a href="${url}" class="btn btn-primary btn-sm" target="_blank" rel="nofollow sponsored noopener">${label}</a>`);

  html = html.replace(/^### (.+)$/gm, "<h3>$1</h3>");
  html = html.replace(/^## (.+)$/gm, (_match, title) => {
    h2Count++;
    let prefix = "";
    if (affiliateUrl && h2Count % 3 === 0) {
      prefix = `<div class="cta-inline"><a href="${affiliateUrl}" class="btn btn-primary btn-sm" target="_blank" rel="nofollow sponsored noopener">${affiliateLabel || DEFAULT_OFFER_CTA} <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg></a></div>`;
    }
    return `${prefix}<h2>${title}</h2>`;
  });
  html = html.replace(/^---$/gm, "<hr>");
  html = html.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  html = html.replace(/(?<!\*)\*([^*\n]+?)\*(?!\*)/g, "<em>$1</em>");
  html = html.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<figure style="margin:24px 0;text-align:center;background:#fff;border-radius:12px;overflow:hidden;padding:12px"><img src="$2" alt="$1" loading="lazy" style="max-width:100%;max-height:500px;height:auto;object-fit:contain;border-radius:8px;margin:0 auto;display:block" /><figcaption style="font-size:0.82rem;color:#6b7280;margin-top:8px">$1</figcaption></figure>');
  html = html.replace(/\[(.+?)\]\((.+?)\)/g, (_match, text, url) => {
    // Les redirections /go/ restent des liens affiliés même si elles utilisent
    // le domaine du site : Google demande donc rel="sponsored" ou "nofollow".
    const isAffiliateRedirect = /^\/go\//i.test(url)
      || /^https?:\/\/(?:www\.)?bonsplansmania\.fr\/go\//i.test(url);
    if (isAffiliateRedirect) {
      const normalizedUrl = normalizeContentInternalUrl(url);
      return normalizedUrl
        ? `<a href="${normalizedUrl}" target="_blank" rel="nofollow sponsored noopener">${text}</a>`
        : text;
    }
    // Autres liens internes : suivis par Google et ouverts dans le même onglet.
    const isInternal = /^(\/|#|https?:\/\/(?:www\.)?bonsplansmania\.fr)/i.test(url);
    if (isInternal) {
      const normalizedUrl = normalizeContentInternalUrl(url);
      return normalizedUrl
        ? `<a href="${normalizedUrl}" rel="noopener">${text}</a>`
        : text;
    }
    return `<a href="${url}" target="_blank" rel="nofollow sponsored noopener">${text}</a>`;
  });
  html = html.replace(/^- (.+)$/gm, "<li>$1</li>");
  html = html.replace(/(<li>[\s\S]*?<\/li>\n?)+/g, "<ul>$&</ul>");
  html = "<p>" + html.replace(/\n\n+/g, "</p><p>") + "</p>";
  html = html.replace(/<p>(<h[23]>)/g, "$1").replace(/(<\/h[23]>)<\/p>/g, "$1");
  html = html.replace(/<p>(<ul>)/g, "$1").replace(/(<\/ul>)<\/p>/g, "$1");
  html = html.replace(/<p>(<hr>)<\/p>/g, "$1");
  html = html.replace(/<p>(<div class="table-wrapper">)/g, "$1").replace(/(<\/div>)<\/p>/g, "$1");
  html = html.replace(/<p>(<div class="product-card">)/g, "$1");
  html = html.replace(/<p>(<blockquote)/g, "$1").replace(/(<\/blockquote>)<\/p>/g, "$1");
  html = html.replace(/<p>\s*<\/p>/g, "");
  return html;
}

function fmt(text: string): string {
  return text
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/(?<!\*)\*([^*]+?)\*(?!\*)/g, "<em>$1</em>");
}
