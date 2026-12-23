import { homeTestCard } from "./homeTestCard";
import { isTechArticle } from "@/lib/tech-article";
import { isModeArticle } from "@/lib/mode-article";
import { isBebeArticle } from "@/lib/bebe-article";
import { isJardinArticle } from "@/lib/jardin-article";
import { homeConditions, todayCopy } from "./todayCopy";
import LatestOffers from "./LatestOffers";
import { isBeauteArticle } from "@/lib/beaute-article";
import { isMaisonArticle } from "@/lib/maison-article";
import { isJouetsArticle } from "@/lib/jouets-article";
import {priceState} from "@/lib/price-review";
import { recentMerchantPrice } from "./merchantFreshness";
import {observed, recentObservation} from "@/lib/offer-observation";
import {eaconnSellerOffer, purchaseTerms, prescriptionLabChristmas, glowriaRoutines} from "@/lib/article-commerce";
import {priorityEligible} from "@/lib/deal-archive";
import { homeSelections } from "@/lib/home-selections";
import Link from "next/link";
import { getAllArticles, isEffectivelyExpired, type Article } from "@/lib/articles";
import Header from "@/app/components/Header";
import HomeConversionSections, { hasHomeDestination } from "./HomeConversionSections";
import EditorialNewsletter from "./EditorialNewsletter";

import { formatCardTitle } from "@/lib/display-title";
import { extractPriceAmount, parsePrice } from "@/lib/price";
import styles from "./refonte.module.css";

const DEAL_CATEGORIES = new Set([
  "bon-plan",
  "bon-plan-beaute",
  "box-beaute",
  "code-promo",
  "calendrier-avent",
]);

const BON_PLAN_CATEGORIES = new Set(["bon-plan", "bon-plan-beaute"]);

function getHomepagePriceDetails(article: Article) {
  if (!BON_PLAN_CATEGORIES.has(article.meta.category)) {
    return { originalPrice: undefined, discountPct: undefined };
  }

  const parsedPrice = parsePrice(article.meta.price);
  const originalPrice = article.meta.prix_origine || parsedPrice.was;
  const promoAmount = parsedPrice.nowAmount ?? extractPriceAmount(article.meta.price);
  const originalAmount = extractPriceAmount(originalPrice);
  const discountPct =
    promoAmount !== undefined &&
    originalAmount !== undefined &&
    originalAmount > promoAmount
      ? Math.round(((originalAmount - promoAmount) / originalAmount) * 100)
      : parsedPrice.discountPct;

  return { originalPrice, discountPct };
}

// Les contenus éditoriaux ont leurs propres rubriques et ne doivent pas
// prendre la place des nouveaux bons plans dans la sélection de l'accueil.
const HOMEPAGE_EDITORIAL_CATEGORIES = new Set([
  "test-avis",
  "comparatif",
  "selection",
]);


function getBrandKey(title: string) {
  const cleaned = formatCardTitle(title)
    .toLocaleLowerCase("fr-FR")
    .replace(/[’']/g, " ")
    .replace(/[^a-z0-9à-ÿ\s-]/g, " ")
    .trim();

  const compoundBrands = [
    "la roche-posay", "l oréal", "the ordinary", "beauty of joseon",
    "elizabeth arden", "jean paul gaultier", "yves saint laurent",
  ];
  return compoundBrands.find((brand) => cleaned.startsWith(brand)) ?? cleaned.split(/\s+/)[0] ?? cleaned;
}

function selectDiverse<T extends { meta: { slug: string; title: string } }>(
  articles: T[],
  count: number,
  excluded = new Set<string>(),
) {
  const selected: T[] = [];
  const brands = new Set<string>();

  for (const article of articles) {
    if (excluded.has(article.meta.slug)) continue;
    const brand = getBrandKey(article.meta.title);
    if (brands.has(brand)) continue;
    selected.push(article);
    brands.add(brand);
    if (selected.length === count) break;
  }

  if (selected.length < count) {
    const selectedSlugs = new Set(selected.map((article) => article.meta.slug));
    for (const article of articles) {
      if (excluded.has(article.meta.slug) || selectedSlugs.has(article.meta.slug)) continue;
      selected.push(article);
      if (selected.length === count) break;
    }
  }
  return selected;
}

export default function RefontePreviewContent({ page = 1 }: { page?: number }) {
  const currentPage = Math.min(3, Math.max(1, page));
  const now = new Date();
  const articles = getAllArticles();
  // Une fiche de lecture peut rester utile après l’échéance du relevé de prix.
  const duvets = articles.filter(({ meta }) =>
    meta.merchant === "Carrefour" && meta.category === "bon-plan" &&
    meta.tags?.includes("couette") && meta.image && meta.priceReview?.status === "confirmed" &&
    priorityEligible(meta, now) && !isEffectivelyExpired(meta)
  );
  const carrefourPost = duvets.find(({ meta }) => meta.title.includes("240 × 220")) ?? duvets[0];
  const active = articles.filter(
    (article) => priorityEligible(article.meta) && !isEffectivelyExpired(article.meta)
      && (!article.meta.priceReview || priceState(article.meta.priceReview, article.meta.merchant || "", now.getTime(), article.meta.endDate).current)
      && article.meta.slug !== "bon-plan-amazon-aestemon-monster-trucks-dinosaures-lot-2-septembre-2026",
  );
  const homepageEligible = active.filter(
    (article) => !HOMEPAGE_EDITORIAL_CATEGORIES.has(article.meta.category),
  );
  const recent = active.filter(a=>DEAL_CATEGORIES.has(a.meta.category) && recentMerchantPrice(a, now));
  const conversionOffers = recent.filter(article => DEAL_CATEGORIES.has(article.meta.category) && article.meta.affiliateUrl && article.meta.price && !/\.svg(?:\?|$)/i.test(article.meta.image));
  // Amazon synchronise ses prix par ASIN, sans relevé manuel dans le texte.
  const amazonOffer = active.find(article => {
    const { meta } = article;
    return meta.merchant?.toLowerCase() === "amazon" && meta.amazonAsin &&
      meta.deal?.kind === "single" && DEAL_CATEGORIES.has(meta.category) &&
      meta.image && !/\.svg(?:\?|$)/i.test(meta.image) && hasHomeDestination(article);
  });
  const merchantOffers = amazonOffer
    ? [amazonOffer, ...conversionOffers.filter(a => a.meta.merchant?.toLowerCase() !== "amazon")]
    : conversionOffers;
  const merchantCounts = new Map<string, number>();
  const visualRank = (a: Article) => Number(!a.meta.image.startsWith("/") && !a.meta.amazonAsin);
  const highlights = [...conversionOffers].sort((a,b)=>visualRank(a)-visualRank(b)).filter(article => {
    // En attente de nouvelles échéances de résiliation confirmées.
    if (article.meta.slug === glowriaRoutines) return false;
    if (/carrefour/i.test(article.meta.merchant || "")) return false;
    if (!todayCopy(article).show) return false;
    const merchant = article.meta.merchant || getBrandKey(article.meta.title);
    const count = merchantCounts.get(merchant) || 0;
    if (count >= 1) return false;
    merchantCounts.set(merchant, count + 1);
    return true;
  }).slice(0, 6);
  // Les trois pages partagent les mêmes exclusions pour éviter les doublons.
  const highlightedSlugs = new Set(highlights.map(article => article.meta.slug));
  const picks = homeSelections(active, highlightedSlugs, now);
  const featuredSlugs = new Set([...highlightedSlugs, ...picks.map(a => a.meta.slug)]);
  const prozis = merchantOffers
    .filter(a => /prozis/i.test(a.meta.merchant || "") && !featuredSlugs.has(a.meta.slug) && hasHomeDestination(a))
    .sort((a, b) => (observed(b.content) || b.meta.updated || b.meta.date)
      .localeCompare(observed(a.content) || a.meta.updated || a.meta.date))[0];
  if (prozis) featuredSlugs.add(prozis.meta.slug);
  const homepageDeals = selectDiverse(homepageEligible, 120, featuredSlugs);
  const items = homepageDeals.map(article => {
    const { originalPrice } = getHomepagePriceDetails(article);
    const conditions = purchaseTerms(article);
    const {meta} = article;
    const stale = !!meta.price && !recentObservation(article.content, meta.merchant || "", now);
    const sellerOffer = meta.slug === eaconnSellerOffer;
    const liveOnly = !sellerOffer && !!meta.amazonAsin && stale && !conditions;
    const stamp = observed(article.content, true) || meta.updated || meta.date;
    const age = now.getTime() - Date.parse(stamp);
    // Keep an older amount explicitly tied to its article, never refresh its timestamp.
    const datedPrice = sellerOffer || !!meta.price && !meta.amazonAsin && (!stale || (age >= -86400000 && age < 7 * 86400000))
      && (BON_PLAN_CATEGORIES.has(meta.category) || meta.category === "box-beaute");
    const dateLabel = datedPrice && stale && meta.slug !== prescriptionLabChristmas && meta.slug !== glowriaRoutines
      ? "Prix de la fiche du " + new Date(stamp).toLocaleDateString("fr-FR", {timeZone:"Europe/Paris"})
      : "";
    const terms = sellerOffer ? "Inter-Stellar · Prix relevé le 14 décembre 2026" : [conditions, dateLabel || (stale && !liveOnly && !datedPrice ? "Prix à confirmer chez le marchand" : "")].filter(Boolean).join(" · ");
    const review = !meta.amazonAsin && meta.productHeading && meta.price ? meta.priceReview : undefined;
    const directMerchantCta = hasHomeDestination(article);
    const {slug,category,title,description,image,imageAlt,date,updated,amazonAsin,merchant,price,affiliateAlias,hideReferencePriceInTitle,referenceLabel,expired} = article.meta;
    const filters: string[] = [];
    if (category === "box-beaute") filters.push("Box beauté");
    else if (category === "bon-plan-beaute" || isBeauteArticle(article.meta)) filters.push("Beauté");
    if (isJouetsArticle(article.meta)) filters.push("Jouets");
    if (isMaisonArticle(article.meta)) filters.push("Maison");
    if (isBebeArticle(article.meta)) filters.push("Bébé");
    if (isTechArticle(article.meta)) filters.push("Coin Tech");
    if (isModeArticle(article.meta)) filters.push("Mode");
    const brands = [merchant, slug, ...(article.meta.tags ?? [])].join(" ");
    if (/\bprozis\b/i.test(brands)) filters.push("Prozis");
    if (/\bninja\b/i.test(brands)) filters.push("Ninja");
    if (isJardinArticle(article.meta)) filters.push("Jardin & animaux");
    return { homeTest: meta.campaign ? homeTestCard(meta.campaign, title + " " + description, article.content) : undefined,
      meta:{contest:meta.contest, campaign:meta.campaign,productHeading:meta.productHeading,deal:meta.deal,slug,category,title,description,image,imageAlt,date,updated,amazonAsin,merchant,price,affiliateAlias,hideReferencePriceInTitle,referenceLabel,expired},
      review, reviewEnd: review ? meta.endDate : undefined,
      filters,originalPrice,terms: homeConditions(article, terms),datedPrice,liveOnly,directMerchantCta };
  });

  const websiteJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "BonsPlansMania",
    url: "https://bonsplansmania.fr",
    description: "Bons plans, codes promo, tests de produits gratuits, concours et box beauté sélectionnés et vérifiés.",
    publisher: {
      "@type": "Organization",
      name: "Bons Plans Mania",
      url: "https://bonsplansmania.fr",
      logo: { "@type": "ImageObject", url: "https://bonsplansmania.fr/icon.svg" },
      contactPoint: { "@type": "ContactPoint", email: "bonsplansmania@gmail.com", contactType: "customer service" },
    },
    potentialAction: {
      "@type": "SearchAction",
      target: "https://bonsplansmania.fr/recherche?q={search_term_string}",
      "query-input": "required name=search_term_string",
    },
  };

  return (
    <main className={styles.shell}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }} />
      <Header activePage="/" />
      {currentPage !== 1 && <h1 className={styles.visuallyHidden}>Dernières offres — page {currentPage}</h1>}
      {currentPage === 1 && <>
        <HomeConversionSections carrefourPost={carrefourPost} initialTime={now.getTime()} highlights={highlights} picks={picks} offers={merchantOffers} prozis={prozis} />
        <div className={styles.newsletterBand}><EditorialNewsletter /></div>
      </>}


      <LatestOffers initialTime={now.getTime()} key={currentPage} items={items} currentPage={currentPage} />

      <section className={styles.manifesto}>
      </section>

      <div data-nosnippet>
      <footer className={styles.footer}>
        <div className={styles.footerBrand}>
          <Link href="/" className={styles.logo}>Bons Plans <em>Mania</em></Link>
          <p>Les bons plans qui valent vraiment le coup, sélectionnés et vérifiés avec soin. Pour faire plaisir à vos proches, découvrez <Link href="/idees-cadeaux" style={{ color: "inherit", textDecoration: "underline", textUnderlineOffset: "3px" }}>La Fabrique à Cadeaux</Link>.</p>
        </div>
        <div className={styles.footerLinks}>
          <h2>À propos</h2>
          <Link href="/qui-suis-je">👋 Qui suis-je</Link>
          <a href="mailto:bonsplansmania@gmail.com">bonsplansmania@gmail.com</a>
          <Link href="/partenariats">Partenariats &amp; collaborations</Link>
        </div>
        <div className={styles.footerLinks}>
          <h2>Informations</h2>
          <Link href="/mentions-legales">Mentions légales</Link>
          <Link href="/confidentialite">Confidentialité</Link>
          <Link href="/marques-partenaires">Toutes les marques</Link>
          <Link href="/bons-plans-amazon">Bons plans Amazon</Link>
        </div>
        <div className={styles.footerBottom}>
          <span>© {new Date().getFullYear()} Bons Plans Mania</span>
          <span>Certains liens peuvent être affiliés, sans coût supplémentaire pour vous.</span>
        </div>
      </footer>
      </div>
    </main>
  );
}
