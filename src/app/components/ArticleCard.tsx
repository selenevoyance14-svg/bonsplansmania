import { ContestCard } from "@/app/components/Contests";
import { TestCard } from "@/app/components/TestCampaign";
import {
    Tag, Gift, Trophy, ShoppingBag, Sparkles, Calendar, TreePine,
    FlaskConical, Percent, ArrowRight, Truck, type LucideIcon,
} from "lucide-react";
import { cardOffer } from "@/lib/card-offer";
import { DEFAULT_OFFER_CTA, DIRECT_DEAL_CATEGORIES, hasDirectMerchantCta, isOfferExpired } from "@/lib/article-commerce";
import CardOffer from "./CardOffer";
import AmazonProductImage from "@/app/components/AmazonProductImage";

import ArticleDateLabel from "@/app/components/ArticleDateLabel";

export type CardCategoryConfig = {
    label: string;
    Icon: LucideIcon;
    color: string;
    cta: string;
    badge?: string;
};

/**
 * Catégories "deal-first" — le CTA de la carte pointe directement vers l'URL affilié
 * (bon plan Amazon, box à commander, code promo à saisir).
 *
 * Les contenus gratuits (concours, test-gratuit) et éditoriaux sont "content-first" :
 * le CTA ouvre l'article pour que la lectrice lise le contenu éditorial avant de sortir.
 */
export const DEAL_FIRST_CATEGORIES = DIRECT_DEAL_CATEGORIES;

export const CATEGORY_CONFIG: Record<string, CardCategoryConfig> = {
    "bon-plan":         { label: "Bon Plan",   Icon: Tag,          color: "bon-plan",         cta: DEFAULT_OFFER_CTA },
    "bon-plan-beaute":  { label: "Bon Plan",   Icon: Tag,          color: "bon-plan",         cta: DEFAULT_OFFER_CTA },
    "test-gratuit":     { label: "Test Gratuit", Icon: Gift,       color: "test-gratuit",     cta: "Voir les détails" },
    "test-avis":        { label: "Test & Avis", Icon: FlaskConical, color: "test-avis",       cta: "Lire le test" },
    "comparatif":       { label: "Comparatif",  Icon: FlaskConical, color: "test-avis",       cta: "Lire le comparatif" },
    "concours":         { label: "Concours",   Icon: Trophy,       color: "concours",         cta: "Voir le concours" },
    "box-beaute":       { label: "Box Beauté", Icon: ShoppingBag,  color: "box-beaute",       cta: "Voir la box" },
    "beaute":           { label: "Beauté",     Icon: Sparkles,     color: "beaute",           cta: "Lire l'article" },
    "selection":        { label: "Beauté",     Icon: Sparkles,     color: "beaute",           cta: "Lire l'article" },
    "calendrier":       { label: "Calendrier", Icon: Calendar,     color: "calendrier",       cta: "Découvrir" },
    "calendrier-avent": { label: "Calendrier de l'Avent", Icon: TreePine, color: "calendrier-avent", cta: "Découvrir" },
    "code-promo":       { label: "Code Promo", Icon: Percent,      color: "code-promo",       cta: "Voir le code", badge: "Code" },
};

type Article = {
    meta: {
        contest?: import("@/lib/contests").Contest;
  campaign?: import("@/lib/test-campaign").Campaign;
        slug: string;
        title: string;
        description: string;
        date: string;
        updated?: string;
        category: string;
        image: string;
        imageAlt: string;
        price?: string;
        prix_origine?: string;
        deliveryPrice?: string;
        merchant?: string;
        expired?: boolean;
        endDate?: string;
        affiliateUrl?: string; direct?:string;
        affiliateLabel?: string;
        deal?: import("@/lib/deal-model").Deal;
        productHeading?: import("@/lib/product-heading").ProductHeading;
    amazonAsin?: string;
    };
};

export default function ArticleCard({
    article,
    priority = false,
}: {
    article: Article;
    priority?: boolean;
}) {
    if(article.meta.contest)return <ContestCard x={article.meta.contest}/>;
    if(article.meta.campaign)return <TestCard x={article.meta.campaign}/>;
    const cat = CATEGORY_CONFIG[article.meta.category] ?? CATEGORY_CONFIG["bon-plan"];
    const isExpired = isOfferExpired(article.meta);
    const { now, savings } = cardOffer(article.meta);
    const {affiliateUrl: _url, ...offer} = article.meta;
    const articleHref = `/article/${article.meta.slug}`;
    const rawAffiliate = article.meta.affiliateUrl;
    // "content-first" (test-avis, comparatif, beaute…) : le footer reste sur l'article même si affiliateUrl existe.
    const hasExternalAffiliate = !!article.meta.direct || hasDirectMerchantCta({
        category: article.meta.category,
        affiliateUrl: rawAffiliate,
        expired: isExpired,
        endDate: article.meta.endDate,
    });
    // On ne laisse JAMAIS le vrai lien affilié dans le HTML : /go/<slug> côté Cloudflare Function fait le 302
    const affiliateHref = article.meta.direct || (hasExternalAffiliate ? `/go/${article.meta.slug}` : rawAffiliate);
    const ctaLabel = hasExternalAffiliate && article.meta.affiliateLabel
        ? article.meta.affiliateLabel
        : cat.cta;
    const merchant = article.meta.merchant;
    const merchantBadge = merchant
        ? hasExternalAffiliate
            ? (
                <a
                    href={affiliateHref!}
                    target="_blank"
                    rel="nofollow noopener sponsored"
                    className="bpm-card-merchant bpm-card-merchant-link"
                    aria-label={`Voir l’offre chez ${merchant}`}
                    title={`Voir l’offre chez ${merchant}`}
                >
                    {merchant}
                </a>
            )
            : <span className="bpm-card-merchant">{merchant}</span>
        : null;
    const rawImage = article.meta.image ?? "";
    const displayImage = rawImage.toLowerCase().endsWith(".svg") ? "/images/articles/_placeholder-bonsplansmania-beige.png" : rawImage;

    return (
        <article className={`bpm-card bpm-card-${cat.color} ${isExpired ? "bpm-card-expired" : ""}`}>
            <a href={articleHref} className="bpm-card-inner-link">
                <div className="bpm-card-image">
                    <AmazonProductImage
                        asin={article.meta.amazonAsin}
                        fallbackSrc={displayImage}
                        alt={article.meta.imageAlt}
                        objectFit="cover"
                        sizes="(max-width: 768px) 100vw, 33vw"
                        priority={priority}
                    />
                    <span className={`bpm-card-pill bpm-pill-${cat.color}`}>
                        <cat.Icon size={12} aria-hidden /> {cat.label}
                    </span>
                    {!article.meta.amazonAsin && savings ? (
                        <span className="bpm-card-discount">{savings}</span>
                    ) : cat.badge ? (
                        <span className={`bpm-card-badge bpm-badge-${cat.color}`}>{cat.badge}</span>
                    ) : null}
                    {isExpired && <span className="bpm-card-expired-badge">Terminé</span>}
                </div>

                <div className="bpm-card-body">
                    <h3 className="bpm-card-title"><CardOffer article={offer} mode="title" /></h3>
                    <p className="bpm-card-excerpt">{article.meta.productHeading?.intro ?? article.meta.description}</p>
                </div>
            </a>

            {(now || article.meta.amazonAsin) && (
                <div className="bpm-card-commerce">
                    <div className="bpm-card-price">
                        <CardOffer article={offer} mode="price" />
                        {article.meta.deliveryPrice && (
                            <span className="bpm-card-delivery" aria-label={`Livraison : ${article.meta.deliveryPrice}`} title="Prix de livraison">
                                <Truck size={17} aria-hidden />
                                <span>{article.meta.deliveryPrice}</span>
                            </span>
                        )}
                        {merchantBadge}
                    </div>
                </div>
            )}

            {hasExternalAffiliate && !isExpired ? (
                <a
                    href={affiliateHref!}
                    target="_blank"
                    rel="nofollow noopener sponsored"
                    className={`bpm-card-footer bpm-footer-${cat.color}`}
                >
                    <ArticleDateLabel className="bpm-card-date" date={article.meta.date} updated={article.meta.updated} variant="posted" />
                    <span className="bpm-card-cta">
                        {ctaLabel} <ArrowRight size={14} aria-hidden />
                    </span>
                </a>
            ) : (
                <a href={articleHref} className={`bpm-card-footer bpm-footer-${cat.color}`}>
                    <ArticleDateLabel className="bpm-card-date" date={article.meta.date} updated={article.meta.updated} variant="posted" />
                    <span className="bpm-card-cta">
                        {cat.cta} <ArrowRight size={14} aria-hidden />
                    </span>
                </a>
            )}
        </article>
    );
}
