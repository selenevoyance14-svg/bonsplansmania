"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { ArrowRight, X } from "lucide-react";
import AmazonProductImage from "@/app/components/AmazonProductImage";
import ListAd from "@/app/components/ListAd";
import { parsePrice } from "@/lib/price";
import { DEFAULT_OFFER_CTA, hasDirectMerchantCta } from "@/lib/article-commerce";

import { newestFirst } from "@/lib/card-order";
import CardOffer from "./CardOffer";
import { cardOffer, type CardOfferData } from "@/lib/card-offer";

interface ArticleListItem extends CardOfferData {
  slug: string;
  title: string;
  description: string;
  date: string;
  image: string;
  imageAlt: string;
  category: string;
  categoryLabel: string;
  categoryColor: string;
  readingTime?: string;
  direct?: string;
  articleCta?: string;
  advent?: boolean;
  expired?: boolean;
  expiresSoon?: boolean;
  endDate?: string;
  featured?: boolean;
  tags?: string[];
  price?: string;
  prix_origine?: string;
  productHeading?: import("@/lib/product-heading").ProductHeading;
    amazonAsin?: string;
  affiliateUrl?: string;
  /** Univers éditoriaux déjà déterminés côté serveur. */
  productTypes?: string[];
}

interface BrandDef {
  /** Identifiant interne (utilisé dans la state) */
  key: string;
  /** Libellé affiché dans le select */
  label: string;
  /** Liste de mots-clés (insensibles à la casse/accents) à chercher dans les tags d'un article.
   *  Un article match si AU MOINS UN de ses tags contient AU MOINS UN keyword. */
  keywords: string[];
}

type ProductTypeDef = BrandDef;

const PER_PAGE = 24;

const CTA_BY_COLOR: Record<string, string> = {
  "bon-plan": DEFAULT_OFFER_CTA,
  "bon-plan-beaute": DEFAULT_OFFER_CTA,
  "test-gratuit": "Voir les détails",
  "test-avis": "Lire le test",
  "comparatif": "Lire le comparatif",
  "concours": "Voir le concours",
  "box-beaute": "Voir la box",
  "code-promo": "Voir le code",
  "beaute": "Lire l'article",
  "calendrier-avent": "Découvrir",
  "calendrier": "Découvrir",
};

const BADGE_BY_COLOR: Record<string, string> = {
  "code-promo": "Code",
};

function normalize(s: string): string {
  return s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}
type SortBy = "discount" | "recent" | "oldest" | "price-asc" | "price-desc";
type PriceRange = "all" | "lt20" | "20to50" | "50to100" | "gt100";

export default function BrandFilter({
  articles,
  brands,
  productTypes = [],
  productTypeAllLabel = "Tous les produits",
  productTypeAriaLabel = "Filtrer par type de produit",
  sortBrandsBy = "count",
  adEvery,
  showPriceFilter = false,
  carrefour = false,
  offerDetailsAtTop = false,
}: {
  articles: ArticleListItem[];
  brands: BrandDef[];
  productTypes?: ProductTypeDef[];
  productTypeAllLabel?: string;
  productTypeAriaLabel?: string;
  sortBrandsBy?: "count" | "alpha";
  adEvery?: number;
  showPriceFilter?: boolean;
  carrefour?: boolean;
  offerDetailsAtTop?: boolean;
}) {
  const [visible, setVisible] = useState(PER_PAGE);
  const [selectedBrand, setSelectedBrand] = useState<string>("");
  const [selectedProductType, setSelectedProductType] = useState<string>("");
  const [priceRange, setPriceRange] = useState<PriceRange>("all");
  const [sortBy, setSortBy] = useState<SortBy>("recent");

  // Conserver les filtres par entrée du navigateur, sans modifier l’URL.
  const [restored, setRestored] = useState(false);
  useEffect(() => {
    const saved = history.state?.bpmBrand;
    if (saved?.path === location.pathname) {
      setVisible(saved.visible);
      setSelectedBrand(saved.selectedBrand);
      setSelectedProductType(saved.selectedProductType);
      setPriceRange(saved.priceRange);
      setSortBy(saved.sortBy);
    }
    setRestored(true);
  }, []);
  useEffect(() => {
    if (!restored) return;
    const bpmBrand = { path: location.pathname, visible, selectedBrand, selectedProductType, priceRange, sortBy };
    history.replaceState({ ...history.state, bpmBrand }, "");
  }, [restored, visible, selectedBrand, selectedProductType, priceRange, sortBy]);

  // Une même marque peut provenir de plusieurs univers avec des clés techniques
  // différentes (ex. `amazon`, `amazon-maison`, `amazon-jardin`). On fusionne
  // donc par libellé affiché afin de ne jamais proposer plusieurs fois la même
  // enseigne dans les pages transversales.
  const uniqueBrands = useMemo(() => {
    const merged = new Map<string, BrandDef>();
    for (const brand of brands) {
      const labelKey = normalize(brand.label);
      const current = merged.get(labelKey);
      if (!current) {
        merged.set(labelKey, brand);
        continue;
      }
      merged.set(labelKey, {
        ...current,
        keywords: Array.from(new Set([...current.keywords, ...brand.keywords])),
      });
    }
    return Array.from(merged.values());
  }, [brands]);

  // Pré-calcul : pour chaque article, trouver les clés des marques qui matchent
  const enriched = useMemo(() => {
    return articles.map((a) => {
      const tagSet = (a.tags || []).map(normalize);
      const matchedKeys: string[] = [];
      for (const brand of uniqueBrands) {
        const normalizedKeywords = brand.keywords.map(normalize);
        const matches = tagSet.some((tag) =>
          normalizedKeywords.some((kw) => tag === kw || tag.includes(kw))
        );
        if (matches) matchedKeys.push(brand.key);
      }
      const productSearchText = normalize([
        a.title,
        carrefour ? "" : a.description,
        a.slug,
        ...(a.tags || []),
      ].join(" "));
      const matchedProductTypeKeys = a.productTypes
        ? a.productTypes.filter((key) => productTypes.some((productType) => productType.key === key))
        : productTypes
            .filter((productType) => {
              const normalizedKeywords = productType.keywords.map(normalize);
              return normalizedKeywords.some((keyword) => productSearchText.includes(keyword));
            })
            .map((productType) => productType.key);
      const parsed = parsePrice(a.price);
      return { article: a, matchedKeys, matchedProductTypeKeys, ...parsed, nowNum: carrefour ? (/^\d[\d \u00a0\u202f]*(?:[.,]\d{1,2})?\s*€(?:\s+au lieu de\s+.+)?$/i.test(a.price?.trim() ?? "") ? parsed.nowAmount : undefined) : parsed.nowAmount };
    });
  }, [articles, uniqueBrands, productTypes, carrefour]);

  // Marques disponibles (≥ 1 article)
  const availableBrands = useMemo(() => {
    const counts = new Map<string, number>();
    for (const e of enriched) {
      for (const key of e.matchedKeys) {
        counts.set(key, (counts.get(key) || 0) + 1);
      }
    }
    return uniqueBrands
      .filter((b) => (counts.get(b.key) || 0) > 0)
      .map((b) => ({ ...b, count: counts.get(b.key) || 0 }))
      .sort((a, b) => {
        if (sortBrandsBy === "alpha") return a.label.localeCompare(b.label);
        return b.count - a.count || a.label.localeCompare(b.label);
      });
  }, [enriched, uniqueBrands, sortBrandsBy]);

  const availableProductTypes = useMemo(() => {
    const counts = new Map<string, number>();
    for (const e of enriched) {
      for (const key of e.matchedProductTypeKeys) {
        counts.set(key, (counts.get(key) || 0) + 1);
      }
    }
    return productTypes
      .filter((productType) => (counts.get(productType.key) || 0) > 0)
      .map((productType) => ({ ...productType, count: counts.get(productType.key) || 0 }));
  }, [enriched, productTypes]);

  const hasPriceData = useMemo(() => enriched.some((e) => e.nowNum !== undefined), [enriched]);

  const filtered = useMemo(() => {
    let list = enriched;
    if (selectedBrand) {
      list = list.filter((e) => e.matchedKeys.includes(selectedBrand));
    }
    if (selectedProductType) {
      list = list.filter((e) => e.matchedProductTypeKeys.includes(selectedProductType));
    }
    if (showPriceFilter && priceRange !== "all") {
      list = list.filter((e) => {
        if (e.nowNum === undefined) return false;
        if (priceRange === "lt20") return e.nowNum < 20;
        if (priceRange === "20to50") return e.nowNum >= 20 && e.nowNum < 50;
        if (priceRange === "50to100") return e.nowNum >= 50 && e.nowNum <= 100;
        return e.nowNum > 100;
      });
    }
    const sorted = [...list];
    const expiredFirst = (a: typeof sorted[number], b: typeof sorted[number]) => {
      const aExp = a.article.expired ? 1 : 0;
      const bExp = b.article.expired ? 1 : 0;
      return aExp - bExp;
    };
    if (sortBy === "discount") {
      sorted.sort((a,b) => (b.discountPct ?? -1) - (a.discountPct ?? -1));
    } else if (sortBy === "recent") {
      sorted.sort((a, b) => expiredFirst(a, b) || newestFirst(a.article,b.article));
    } else if (sortBy === "oldest") {
      sorted.sort((a, b) => expiredFirst(a, b) || (new Date(a.article.date).getTime() - new Date(b.article.date).getTime()));
    } else if (sortBy === "price-asc") {
      sorted.sort((a, b) => expiredFirst(a, b) || ((a.nowNum ?? Infinity) - (b.nowNum ?? Infinity)));
    } else if (sortBy === "price-desc") {
      sorted.sort((a, b) => expiredFirst(a, b) || ((b.nowNum ?? -Infinity) - (a.nowNum ?? -Infinity)));
    }
    return sorted.map((e) => e.article);
  }, [enriched, selectedBrand, selectedProductType, priceRange, sortBy, showPriceFilter]);

  const activeFilters = (selectedBrand ? 1 : 0) + (selectedProductType ? 1 : 0) + (priceRange !== "all" ? 1 : 0) + (sortBy !== "recent" ? 1 : 0);
  const reset = () => {
    setSelectedBrand("");
    setSelectedProductType("");
    setPriceRange("all");
    setSortBy("recent");
    setVisible(PER_PAGE);
  };

  const shown = filtered.slice(0, visible);
  const hasMore = visible < filtered.length;



  const selectStyle: React.CSSProperties = {
    padding: "8px 12px",
    paddingRight: "32px",
    border: "1px solid #e5e7eb",
    borderRadius: "8px",
    background: "white",
    fontSize: "0.88rem",
    fontWeight: 600,
    color: "#1f2937",
    cursor: "pointer",
    appearance: "none",
    backgroundImage: "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%236b7280' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'><polyline points='6 9 12 15 18 9'/></svg>\")",
    backgroundRepeat: "no-repeat",
    backgroundPosition: "right 10px center",
  };
  const activeSelectStyle: React.CSSProperties = {
    ...selectStyle,
    borderColor: "#1f2937",
    background: "#1f2937",
    color: "white",
    backgroundImage: "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'><polyline points='6 9 12 15 18 9'/></svg>\")",
    backgroundRepeat: "no-repeat",
    backgroundPosition: "right 10px center",
  };

  return (
    <>
      <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "24px", flexWrap: "wrap" }}>
        {availableBrands.length > 0 && (
          <select
            value={selectedBrand}
            onChange={(e) => {
              setSelectedBrand(e.target.value);
              setVisible(PER_PAGE);
            }}
            style={selectedBrand ? activeSelectStyle : selectStyle}
            aria-label="Filtrer par marque"
          >
            <option value="">Toutes les marques</option>
            {availableBrands.map((b) => (
              <option key={b.key} value={b.key}>
                {b.label} ({b.count})
              </option>
            ))}
          </select>
        )}

        {availableProductTypes.length > 0 && (
          <select
            value={selectedProductType}
            onChange={(e) => {
              setSelectedProductType(e.target.value);
              setVisible(PER_PAGE);
            }}
            style={selectedProductType ? activeSelectStyle : selectStyle}
            aria-label={productTypeAriaLabel}
          >
            <option value="">{productTypeAllLabel}</option>
            {availableProductTypes.map((productType) => (
              <option key={productType.key} value={productType.key}>
                {productType.label} ({productType.count})
              </option>
            ))}
          </select>
        )}

        {showPriceFilter && hasPriceData && (
          <select
            value={priceRange}
            onChange={(e) => {
              setPriceRange(e.target.value as PriceRange);
              setVisible(PER_PAGE);
            }}
            style={priceRange !== "all" ? activeSelectStyle : selectStyle}
            aria-label="Filtrer par budget"
          >
            <option value="all">Tous les prix</option>
            <option value="lt20">Moins de 20 €</option>
            <option value="20to50">De 20 € à 50 €</option>
            <option value="50to100">De 50 € à 100 €</option>
            <option value="gt100">Plus de 100 €</option>
          </select>
        )}

        <select
          value={sortBy}
          onChange={(e) => {
            setSortBy(e.target.value as SortBy);
            setVisible(PER_PAGE);
          }}
          style={sortBy !== "recent" ? activeSelectStyle : selectStyle}
          aria-label="Trier par"
        >
          <option value="recent">Plus récent</option>
          <option value="oldest">Plus ancien</option>
          {hasPriceData && <option value="price-asc">Prix croissant</option>}
          {hasPriceData && <option value="price-desc">Prix décroissant</option>}
          {carrefour && <option value="discount">Plus grosse réduction</option>}
        </select>

        <span style={{ marginLeft: "auto", color: "#6b7280", fontSize: "0.88rem" }}>
          {filtered.length} article{filtered.length > 1 ? "s" : ""}
        </span>
        {activeFilters > 0 && (
          <button
            onClick={reset}
            style={{
              padding: "8px 12px",
              background: "transparent",
              color: "#DC2626",
              border: "1px solid #DC262644",
              borderRadius: "8px",
              cursor: "pointer",
              fontWeight: 600,
              fontSize: "0.85rem",
              display: "inline-flex",
              alignItems: "center",
              gap: "4px",
            }}
          >
            <X size={14} /> Effacer
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div style={{ textAlign: "center", padding: "48px 0", color: "#6b7280" }}>
          <p style={{ marginBottom: "16px" }}>Aucun article ne correspond.</p>
          <button onClick={reset} style={{ padding: "10px 20px", background: "#1f2937", color: "white", border: "none", borderRadius: "8px", cursor: "pointer", fontWeight: 600 }}>
            Réinitialiser
          </button>
        </div>
      ) : (
        <>
          <OfferList shown={shown} carrefour={carrefour} adEvery={adEvery ?? 0} offerDetailsAtTop={offerDetailsAtTop} />
          {hasMore && (
            <div style={{ textAlign: "center", marginTop: "40px" }}>
              <button onClick={() => setVisible((v) => v + PER_PAGE)} className="btn btn-primary" style={{ cursor: "pointer" }}>
                Voir plus d&apos;articles ({filtered.length - visible} restants)
              </button>
            </div>
          )}
        </>
      )}
    </>
  );
}

export type { BrandDef, ProductTypeDef };

export function OfferList({shown,carrefour=false,adEvery=-1,offerDetailsAtTop=false}:{
  shown:ArticleListItem[]; carrefour?:boolean;adEvery?:number;offerDetailsAtTop?:boolean
}) {
  return (
          <div className="bpm-card-h-grid">
            {shown.map((article, index) => {
              const cta = article.articleCta ?? (article.advent && !article.direct ? "Voir les détails" : carrefour ? "Voir les conditions" : CTA_BY_COLOR[article.categoryColor] ?? "Lire l'article");
              const badge = BADGE_BY_COLOR[article.categoryColor];
              const savings = article.amazonAsin ? undefined : cardOffer(article).savings;
              const amazonAsin = article.amazonAsin
                || article.affiliateUrl?.match(/amazon\.fr\/[^\s]*\/dp\/([A-Z0-9]{10})/i)?.[1]
                || article.affiliateUrl?.match(/amazon\.fr\/dp\/([A-Z0-9]{10})/i)?.[1];
              const hasExternalAffiliate = article.advent ? !!article.direct : !!article.direct || hasDirectMerchantCta({
                category: article.category,
                affiliateUrl: article.affiliateUrl,
                expired: article.expired,
                endDate: article.endDate,
              });
              // Le vrai lien affilié reste côté serveur (Cloudflare Function /go/[slug])
              const affiliateHref = article.direct || (hasExternalAffiliate ? `/go/${article.slug}` : "#");
              return (
                <Fragment key={article.slug}>
                  <article className={`bpm-card-h bpm-card-h-${article.categoryColor} ${article.expired ? "bpm-card-h-expired" : ""}`}>
                    <a
                      href={article.advent && article.direct || `/article/${article.slug}`}
                      {...(article.advent && article.direct ? {target: "_blank", rel: "nofollow sponsored noopener"} : {})}
                      className="bpm-card-h-main-link"
                      aria-label={article.title}
                    />
                    <div className="bpm-card-h-image">
                      {amazonAsin ? (
                        <AmazonProductImage
                          asin={amazonAsin}
                          fallbackSrc={article.image.toLowerCase().endsWith(".svg") ? "/images/articles/_placeholder-bonsplansmania.png" : article.image}
                          alt={article.imageAlt}
                          objectFit="contain"
                          padding="8px"
                          sizes="(max-width: 768px) 120px, 200px"
                        />
                      ) : (
                        <Image
                          src={article.image.toLowerCase().endsWith(".svg") ? "/images/articles/_placeholder-bonsplansmania.png" : article.image}
                          alt={article.imageAlt}
                          fill
                          style={{ objectFit: "contain", padding: "8px" }}
                          sizes="(max-width: 768px) 120px, 200px"
                          loading="lazy"
                        />
                      )}
                      {savings ? <span className="bpm-card-h-discount">{savings}</span> : badge ? <span className={`bpm-card-h-badge bpm-badge-${article.categoryColor}`}>{badge}</span> : null}
                      {article.expired && <span className="bpm-card-h-expired-badge">Terminé</span>}
                      {!article.expired && article.expiresSoon && <span className="bpm-card-h-soon-badge">⏰ Bientôt fini</span>}
                    </div>
                    <div className="bpm-card-h-body">
                      <div className="bpm-card-h-meta">
                        <span className={`bpm-card-h-pill bpm-pill-${article.categoryColor}`}>{article.categoryLabel}</span>
                        <span className="bpm-card-h-sep" aria-hidden>·</span>
                        <time className="bpm-card-h-date">
                          {new Date(article.date.length === 10 ? article.date + "T12:00:00" : article.date).toLocaleDateString("fr-FR", { day: "numeric", month: "short", timeZone: "Europe/Paris" })}
                        </time>
                      </div>
                      <h2 className="bpm-card-h-title"><CardOffer article={article} mode="title" /></h2>
                      {offerDetailsAtTop && <CardOffer article={article} mode="status" />}
                      {article.advent && offerDetailsAtTop && <CardOffer article={article} mode="reference" />}
                      <p className="bpm-card-h-excerpt">{article.productHeading?.intro ?? article.description}</p>
                      <div className="bpm-card-h-footer">
                        {!(article.advent && offerDetailsAtTop) && <CardOffer article={article} mode={offerDetailsAtTop ? "reference" : "price"} />}
                        {article.advent && article.direct && (
                          <a href={`/article/${article.slug}`} style={{position:"relative",zIndex:2,textDecoration:"underline"}} aria-label={`Détails de l’offre — ${article.title}`}>Détails</a>
                        )}
                        {hasExternalAffiliate ? (
                          <a
                            href={affiliateHref}
                            target="_blank"
                            rel="nofollow noopener sponsored"
                            className={`bpm-card-h-cta bpm-cta-${article.categoryColor}`}
                            aria-label={`${cta} — ${article.title}`}
                          >
                            {cta} <ArrowRight size={14} aria-hidden />
                          </a>
                        ) : (
                          <a
                            href={`/article/${article.slug}`}
                            className={`bpm-card-h-cta bpm-cta-${article.categoryColor}`}
                            aria-label={`${cta} — ${article.title}`}
                          >
                            {cta} <ArrowRight size={14} aria-hidden />
                          </a>
                        )}
                      </div>
                    </div>
                  </article>
                  {adEvery >= 0 && <ListAd afterCard={index + 1} every={adEvery} />}
                </Fragment>
              );
            })}
          </div>
  );
}
