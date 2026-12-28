import { homeTestCard } from "./homeTestCard";
import { homeConditions, todayCopy } from "./todayCopy";
import LatestOffers from "./LatestOffers";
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

import { execFileSync } from "node:child_process";
import { getEffectiveSortDate } from "@/lib/articles";
import { shouldHideAmazonPrice } from "@/lib/article-commerce";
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

// Les dates éditoriales sont au jour près. Départager les publications du
// même jour par leur arrivée dans Git, sans modifier l’ordre du fil général.
function recentOrder() {
  const ranks = new Map<string, number>();
  try {
    const paths = execFileSync("git", ["log", "-100", "--format=", "--name-only", "--", "content"], { encoding: "utf8", stdio: ["ignore","pipe","ignore"] });
    for (const path of paths.split("\n")) {
      const slug = path.match(/^content\/(.+)\.mdx$/)?.[1];
      if (slug && !ranks.has(slug)) ranks.set(slug, ranks.size);
    }
  } catch { /* Export sans historique Git : conserver le tri éditorial. */ }
  return (a: Article, b: Article) => getEffectiveSortDate(b.meta) - getEffectiveSortDate(a.meta)
    || (ranks.get(a.meta.slug) ?? ranks.size) - (ranks.get(b.meta.slug) ?? ranks.size);
}

export default function RefontePreviewContent({ page = 1 }: { page?: number }) {
  const currentPage = Math.min(3, Math.max(1, page));
  const now = new Date();
  const articles = getAllArticles();
  // Une fiche de lecture peut rester utile après l’échéance du relevé de prix.
  const order = recentOrder();
  const carrefourPost = articles.filter(({ meta }) =>
    meta.merchant === "Carrefour" && meta.category === "bon-plan" && !meta.guide &&
    meta.image && meta.priceReview?.status === "confirmed" &&
    priorityEligible(meta, now) && !isEffectivelyExpired(meta)
  ).sort(order)[0];
  const active = articles.filter(
    (article) => priorityEligible(article.meta) && !isEffectivelyExpired(article.meta)
      && (!article.meta.priceReview || priceState(article.meta.priceReview, article.meta.merchant || "", now.getTime(), article.meta.endDate).current)
      && article.meta.slug !== "bon-plan-amazon-aestemon-monster-trucks-dinosaures-lot-2-septembre-2026",
  );
  const ordered = active.filter(a => DEAL_CATEGORIES.has(a.meta.category)).sort(order);
  const recent = ordered.filter(a => recentMerchantPrice(a, now));
  const conversionOffers = recent.filter(article => article.meta.affiliateUrl && article.meta.price && !/\.svg(?:\?|$)/i.test(article.meta.image));
  // Amazon synchronise ses prix par ASIN, sans relevé manuel dans le texte.
  const amazonOffers = ordered.filter(article => {
    const { meta } = article;
    return meta.merchant?.toLowerCase() === "amazon" && meta.amazonAsin &&
      meta.deal?.kind === "single" && !shouldHideAmazonPrice(meta.slug) &&
      meta.image && !/\.svg(?:\?|$)/i.test(meta.image) && hasHomeDestination(article);
  });
  const amazonOffer = amazonOffers[0];
  const merchantOffers = amazonOffer
    ? [amazonOffer, ...conversionOffers.filter(a => a.meta.merchant?.toLowerCase() !== "amazon")]
    : conversionOffers;
  // Réserves si Amazon ne confirme pas le stock ou si un relevé expire.
  const seen = new Set<string>();
  const highlights = [...amazonOffers.slice(0, 10), ...ordered.filter(({meta}) =>
    meta.affiliateUrl && meta.price && !/\.svg(?:\?|$)/i.test(meta.image) &&
    !meta.amazonAsin && meta.merchant?.toLowerCase() !== "amazon" && meta.image &&
    !meta.guide && meta.slug !== glowriaRoutines
  ).filter(a => todayCopy(a).show).slice(0, 10)].sort(order).filter(({meta}) => {
    const key = meta.amazonAsin || meta.affiliateUrl || meta.slug;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  // Les trois pages partagent les mêmes exclusions pour éviter les doublons.
  const highlightedSlugs = new Set(highlights.slice(0, 6).map(article => article.meta.slug));
  const picks = homeSelections(active, highlightedSlugs, now);
  const featuredSlugs = new Set([...highlightedSlugs, ...picks.map(a => a.meta.slug)]);
  const prozis = merchantOffers
    .filter(a => /prozis/i.test(a.meta.merchant || "") && !featuredSlugs.has(a.meta.slug) && hasHomeDestination(a))
    .sort((a, b) => (observed(b.content) || b.meta.updated || b.meta.date)
      .localeCompare(observed(a.content) || a.meta.updated || a.meta.date))[0];
  if (prozis) featuredSlugs.add(prozis.meta.slug);
  const homepageDeals = active.filter(({meta}) => !featuredSlugs.has(meta.slug)).slice(0, 120);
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
    return { presentation: meta.guide?.presentation, end: meta.endDate, homeTest: meta.campaign ? homeTestCard(meta.campaign, title + " " + description, article.content) : undefined,
      meta:{contest:meta.contest, campaign:meta.campaign,productHeading:meta.productHeading,deal:meta.deal,slug,category,title,description,image,imageAlt,date,updated,amazonAsin,merchant,price,affiliateAlias,hideReferencePriceInTitle,referenceLabel,expired},
      review, reviewEnd: review ? meta.endDate : undefined,
      originalPrice,terms: homeConditions(article, terms),datedPrice,liveOnly,directMerchantCta };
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
