"use client";
import "./latest-campaigns.css";
import { ContestCard } from "@/app/components/Contests";
import { TestCard } from "@/app/components/TestCampaign";
import { offerLink } from "./offerLink";
import {useEffect, useState} from "react";
import {priceState, type PriceReview} from "@/lib/price-review";
import ProductCardTitle from "../components/ProductCardTitle";
import type {Article} from "@/lib/articles";
import {withoutAmount} from "@/lib/article-commerce";
import { canUseLiveAmazonTitle } from "@/lib/amazon-title";
import HomeOfferPrice from "./HomeOfferPrice";
import { Fragment } from "react";
import Link from "next/link";
import { ArrowUpRight, Truck } from "lucide-react";
import ListAd from "@/app/components/ListAd";
import AmazonProductImage from "@/app/components/AmazonProductImage";
import ArticleDateLabel from "@/app/components/ArticleDateLabel";
import { formatCardTitle } from "@/lib/display-title";
import styles from "./refonte.module.css";
const labels: Record<string, string> = {
  "bon-plan": "Bon plan repéré",
  "bon-plan-beaute": "Trouvaille beauté",
  "box-beaute": "Box du mois",
  "code-promo": "Code à retenir",
  concours: "Concours ouvert",
  "test-gratuit": "Test gratuit",
  comparatif: "Le guide",
};

const BON_PLAN_CATEGORIES = new Set(["bon-plan", "bon-plan-beaute", "calendrier-avent", "calendrier"]);


const filters = ["Beauté", "Jouets", "Box beauté", "Maison", "Bébé", "Coin Tech", "Mode", "Prozis", "Ninja", "Jardin & animaux"];
type Item = {
  meta: Pick<Article["meta"], "contest"|"campaign"|"productHeading"|"deal"|"slug"|"category"|"title"|"description"|"image"|"imageAlt"|"date"|"updated"|"amazonAsin"|"merchant"|"price"|"deliveryPrice"|"affiliateAlias"|"hideReferencePriceInTitle"|"referenceLabel"|"expired">;
  filters:string[];
  originalPrice?:string;
  terms:string;
  review?: PriceReview;
  reviewEnd?: string;
  datedPrice:boolean;
  liveOnly:boolean;
  directMerchantCta:boolean;
};

export default function LatestOffers({items,currentPage,initialTime}:{items:Item[];currentPage:number;initialTime:number}){
  const [now,setNow]=useState(initialTime);
  useEffect(()=>{
    const update=()=>setNow(Date.now());
    update();
    const timer=window.setInterval(update,60000);
    return ()=>window.clearInterval(timer);
  },[]);
  const [filter,setFilter]=useState("");
  const [limit,setLimit]=useState(40);
  const filtered=!filter?items:items.filter(i=>i.filters.includes(filter));
  const deals=!filter?items.slice((currentPage-1)*40,currentPage*40):filtered.slice(0,limit);
  return (
      <section className={styles.selection} id="selection">
        <header className={styles.sectionHeading}>
          <div><h2>Dernières offres</h2></div>
          <Link href="/bons-plans-en-cours">Voir toutes les offres <ArrowUpRight size={15} /></Link>
        </header>

        <div className={styles.offerToolbar}>
          <select className={styles.offerSelect} aria-label="Filtrer les dernières offres par catégorie"
            value={filter} onChange={event => {
              setFilter(event.target.value);
              setLimit(40);
            }}>
            <option value="">Choisir une catégorie</option>
            {filters.map(label => <option key={label} value={label}>{label}</option>)}
          </select>
        </div>
        {!deals.length && <p>Aucune offre dans cette catégorie pour le moment.</p>}
        <div className={styles.editorialGrid} data-latest-offers>
          {deals.map((article, index) => {
            if(article.meta.contest)return <ContestCard key={article.meta.slug} x={article.meta.contest}/>;
            if(article.meta.campaign)return <TestCard key={article.meta.slug} x={article.meta.campaign}/>;
            const { originalPrice, datedPrice, liveOnly, review } = article;
            const state = review && priceState(review, article.meta.merchant || "", now, article.reviewEnd);
            const directMerchantCta = article.directMerchantCta && (!state || state.current);
            const terms = review && state ? (state.current || review.status === "pending"
              ? review.note : "Tarif relevé le " + state.date + ". Consultez le marchand pour le prix actuel.") : article.terms;
            const showPrice = datedPrice || !terms || (!!article.meta.amazonAsin && !liveOnly && !terms.includes("Prix à confirmer"));
            const link = offerLink(article.meta, directMerchantCta, "home_latest");
            const asin = !datedPrice && !article.meta.expired && canUseLiveAmazonTitle(article.meta.category, `${article.meta.title} ${article.meta.description} ${article.meta.slug}`) ? article.meta.amazonAsin : undefined;
            return (
            <Fragment key={article.meta.slug}>
            <article className={index === 0 ? styles.featuredCard : styles.card}>
              <a {...link} className={styles.imageWrap}>
                <AmazonProductImage
                  asin={article.meta.amazonAsin}
                  fallbackSrc={article.meta.image}
                  alt={article.meta.imageAlt}
                  sizes={index === 0 ? "(max-width: 800px) 90vw, 50vw" : "(max-width: 800px) 75vw, 24vw"}
                  priority={index === 0}
                  objectFit="contain"
                  padding="12px"
                />
                <span>{state && !state.current ? "Relevé passé" : labels[article.meta.category] ?? "Nouveau"}</span>
              </a>
              <div className={styles.cardCopy}>
                <ArticleDateLabel
                  className={styles.postedBadge}
                  date={article.meta.date}
                  updated={article.meta.updated}
                  variant="posted"
                />
                <h3><a {...link}>{state && article.meta.productHeading
                  ? <ProductCardTitle heading={{...article.meta.productHeading,
                      title: (state.current ? "" : "Ancien tarif · ") + article.meta.productHeading.title,
                      detail: state.current ? article.meta.productHeading.detail : "Relevé du " + state.date + " · Offre non confirmée"}}
                      price={article.meta.price?.match(/^\d+(?:[,.]\d{1,2})?\s*€/u)?.[0]} />
                  : (BON_PLAN_CATEGORIES.has(article.meta.category) || article.meta.category === "box-beaute")
                  ? <HomeOfferPrice heading={article.meta.productHeading} deal={article.meta.deal} referenceLabel={article.meta.referenceLabel} mode="title"
                        title={liveOnly || !showPrice ? withoutAmount(article.meta.title) : article.meta.title}
                        price={liveOnly || !showPrice ? undefined : article.meta.price}
                        originalPrice={liveOnly || !showPrice ? undefined : originalPrice}
                        hideReferencePriceInTitle={article.meta.hideReferencePriceInTitle} asin={asin} />
                  : formatCardTitle(article.meta.title)}</a></h3>
                <p className={state ? styles.priceReview : undefined}>{terms ? <small>{terms}</small> : article.meta.description}</p>
                <div className={styles.cardFooter}>
                  <div className={styles.priceGroup}>
                    {!state && showPrice && (article.meta.price || asin) && (
                      <HomeOfferPrice heading={article.meta.productHeading} deal={article.meta.deal} referenceLabel={article.meta.referenceLabel} mode="price" price={liveOnly ? undefined : article.meta.price}
                        originalPrice={liveOnly ? undefined : originalPrice} asin={asin} />
                    )}
                    {!state && article.meta.deliveryPrice ? (
                      <span className={styles.deliveryPrice} aria-label={`Livraison : ${article.meta.deliveryPrice}`} title="Prix de livraison">
                        <Truck size={17} aria-hidden />
                        <span>{article.meta.deliveryPrice}</span>
                      </span>
                    ) : null}
                    {directMerchantCta && article.meta.merchant ? (
                      <a className={styles.merchantName} href={`/go/${article.meta.affiliateAlias || article.meta.slug}`} target="_blank" rel="nofollow sponsored noopener" aria-label={`Voir l’offre chez ${article.meta.merchant}`}>{article.meta.merchant}</a>
                    ) : null}
                  </div>
                  {directMerchantCta ? (
                    <a data-affiliate-position="home_latest" data-affiliate-merchant={article.meta.merchant} className={styles.offerButton} href={`/go/${article.meta.affiliateAlias || article.meta.slug}`} target="_blank" rel="nofollow sponsored noopener" aria-label={`Voir l’offre ${article.meta.title} sur le site marchand`}>
                      <span>Voir l’offre</span><ArrowUpRight size={15} />
                    </a>
                  ) : (
                    <Link className={styles.articleButton} href={`/article/${article.meta.slug}`} aria-label={`Lire l’article ${article.meta.title}`}>
                      <span>{terms ? "Voir les conditions" : "Lire l’article"}</span><ArrowUpRight size={15} />
                    </Link>
                  )}
                </div>
              </div>
            </article>
            {(index + 1) % 5 === 0 ? (
              <ListAd
                afterCard={index + 1}
                every={5}
                force
                ariaLabel={`Publicité après l'offre ${index + 1}`}
              />
            ) : null}
            {currentPage === 1 && index === 7 ? (
              <aside className={styles.carrefourGuide} aria-labelledby="carrefour-guide-title">
                <div>
                  <h2 id="carrefour-guide-title">🛒 Vos produits Carrefour 100% gratuits !</h2>
                  <p>Économisez sur vos courses et testez gratuitement de grandes marques en magasin grâce au programme officiel <em>MonAvisLeRendGratuit</em>. Consultez les produits disponibles et les conditions de participation directement sur Carrefour.</p>
                </div>
                <a
                  href="https://communaute.carrefour.fr/app/730/channel/tester-des-produits-2238"
                  target="_blank"
                  rel="noopener"
                  aria-label="Voir les produits à tester sur le site officiel MonAvisLeRendGratuit"
                >
                  Voir les produits à tester <ArrowUpRight size={16} />
                </a>
              </aside>
            ) : null}
            </Fragment>
            );
          })}
        </div>
        {!filter ? <nav className={styles.pagination} aria-label="Pages des bons plans">
          {[1, 2, 3].map((pageNumber) => (
            <Link
              key={pageNumber}
              href={pageNumber === 1 ? "/#selection" : `/page/${pageNumber}#selection`}
              className={pageNumber === currentPage ? styles.paginationActive : ""}
              aria-current={pageNumber === currentPage ? "page" : undefined}
            >
              {pageNumber}
            </Link>
          ))}
        </nav> : filtered.length > limit && <div className={styles.moreOffers}>
          <button type="button" onClick={()=>setLimit(n=>n+40)}>Voir plus d’offres ({filtered.length-limit})</button>
        </div>}
      </section>
  );
}
