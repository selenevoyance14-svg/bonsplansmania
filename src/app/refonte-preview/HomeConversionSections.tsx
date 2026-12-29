import { observed as observedDate } from "@/lib/offer-observation";
import { reviewDue } from "@/lib/gift-freshness";
import CarrefourMerchantOffer from "./CarrefourMerchantOffer";
import { carrefourDeadline, recentMerchantPrice } from "./merchantFreshness";
import ProzisMerchantOffer from "./ProzisMerchantOffer";
import Image from "next/image";
import ProzisOffer from '../components/ProzisOffer';
import Link from "next/link";
import DailySelections from "./DailySelections";
import FeaturedPartner from "@/app/components/FeaturedPartner";
import generated from "../../../functions/data/affiliate-mapping.json";
import manual from "../../../functions/data/manual-affiliate-mapping.json";
import { coversCampaign, FEATURED_PARTNER } from "@/lib/featured-partner";
import AmazonProductImage from "@/app/components/AmazonProductImage";
import TodayRail from "./TodayRail";
import { homeConditions, todayCopy } from "./todayCopy";
import ProductCardTitle from "../components/ProductCardTitle";
import HomeOfferPrice from "./HomeOfferPrice";
import { type Article } from "@/lib/articles";

import { GIFT_CAPS, GIFT_RECIPIENTS } from "@/lib/gift-shortcuts";
import styles from "./refonte.module.css";

const merchants = [
  { name: "Prozis", match: "prozis", href: "/marque/prozis", note: "Conditions propres à chaque offre" },
  { name: "Carrefour", match: "carrefour", href: "/marque/carrefour", note: "Remises et avantages carte : consultez les conditions" },
  { name: "Amazon", match: "amazon", href: "/bons-plans-amazon", note: "Prix et coupons à vérifier sur la fiche produit" },
];

import { recentObservation } from "@/lib/offer-observation";
import { offerLink } from "./offerLink";
import { eaconnSellerOffer, hasDirectMerchantCta, multipleChoices, purchaseTerms, withoutAmount, wheyExample, prescriptionLabChristmas } from "@/lib/article-commerce";
export function hasHomeDestination({ meta, content }: Article, primaryOffer?: string) {
  if (meta.guide || !hasDirectMerchantCta(meta)) return false;
  const alias = meta.affiliateAlias || meta.slug;
  const entry: string | { url: string; startsAt?: string; endsAt?: string } | undefined =
    manual[alias as keyof typeof manual] ?? generated[alias as keyof typeof generated];
  if (typeof entry === "string" || !entry?.url || !/^https?:\/\//i.test(entry.url) || /^(?:www\.)?bonsplansmania\.fr$/i.test(new URL(entry.url).hostname)) return false;
  if (meta.slug !== wheyExample && multipleChoices(content, meta.supportAliases)) {
    if (!primaryOffer) return false;
    const product = manual[primaryOffer as keyof typeof manual] ?? generated[primaryOffer as keyof typeof generated];
    if (!product || typeof product === "string" || product.url !== entry.url) return false;
  }
  const now = Date.now();
  return (!entry.startsAt || Date.parse(entry.startsAt) <= now) && (!entry.endsAt || Date.parse(entry.endsAt) > now);
}

function cardTitle(article: Article) {
  const {meta} = article;
  const asin = meta.slug === eaconnSellerOffer ? undefined : meta.amazonAsin;
  if (meta.productHeading) return <CardPrice article={article} title />;
  return <HomeOfferPrice deal={meta.deal} mode="title" title={meta.title}
    asin={asin} price={meta.price} originalPrice={meta.prix_origine} referenceLabel={meta.referenceLabel} hideReferencePriceInTitle={meta.hideReferencePriceInTitle} />;
}
function CardPrice({article, title = false}:{article:Article; title?:boolean}) {
  const terms = purchaseTerms(article);
  const {meta} = article;
  const example = meta.slug === wheyExample;
  const kenwood = meta.slug === "kenwood-chef-xl-kvl4110s-cdiscount-2026";
  const displayPrice = meta.price && (!terms || example || kenwood || meta.slug === prescriptionLabChristmas ||
    (!meta.amazonAsin && recentMerchantPrice(article)));
  const details = meta.slug === eaconnSellerOffer ? "Relevé du 14 décembre" :
    example ? "Exemple du 13 déc. hors port · FREE puis BONSMANIA" :
    kenwood ? "Prix payé · remboursement éventuel en plus" : homeConditions(article, terms);
  if (title && meta.productHeading) {
    if ((meta.slug.includes("prozis") && !recentObservation(article.content, "Prozis")) || (!displayPrice && (terms || !meta.amazonAsin)))
      return <ProductCardTitle heading={meta.productHeading} />;
    return <HomeOfferPrice heading={meta.productHeading} deal={meta.deal} mode="title" asin={meta.slug === eaconnSellerOffer ? undefined : meta.amazonAsin} price={meta.price} />;
  }
  return <>
    {(displayPrice || (!terms && meta.amazonAsin)) &&
      <HomeOfferPrice heading={meta.productHeading} deal={meta.deal} mode="price" asin={meta.slug === eaconnSellerOffer ? undefined : meta.amazonAsin} price={meta.price} originalPrice={meta.prix_origine} referenceLabel={meta.referenceLabel} />}
    {details && <small>{details}</small>}
  </>;
}

export default function HomeConversionSections({ highlights, offers, picks, prozis, carrefourPost, initialTime }: { carrefourPost?: Article; initialTime:number; prozis?:Article; highlights: Article[]; offers: Article[]; picks: (Article & {reserve?: boolean})[] }) {
  const alias = FEATURED_PARTNER.primaryCtaHref.slice(4);
  const destination = manual[alias as keyof typeof manual] ?? generated[alias as keyof typeof generated];
  const campaign = coversCampaign(FEATURED_PARTNER,typeof destination === "string" ? {url:destination} : destination) ? FEATURED_PARTNER : {...FEATURED_PARTNER,active:false};
  const groups = merchants.map(merchant => {
    if (merchant.match==="prozis") return {merchant, items:prozis?[prozis]:[]};
    const matches = offers.filter(a => a.meta.merchant?.toLowerCase().includes(merchant.match));
    if (merchant.match === "carrefour") return {merchant, items: matches.filter(a => !a.meta.guide && hasHomeDestination(a)).slice(0, 1)};
    const other = matches.filter(a=>a.meta.price && !highlights.slice(0,6).some(h=>h.meta.slug===a.meta.slug));
    const priced = matches.filter(a=>a.meta.price);
    return {merchant, items:(other.length ? other : priced.length ? priced : matches).slice(0,1)};
  }).filter(group=>group.items.length || group.merchant.match !== "amazon");
  return <>
    <ProzisOffer place="top" />
    <nav className={styles.giftBar} aria-label="Idées cadeaux par budget">
      <Link href="/idees-cadeaux" className={styles.giftIntro}>La Fabrique à Cadeaux <span aria-hidden="true">→</span></Link>
      <div className={styles.giftBudgets}>
        {GIFT_CAPS.map(cap => <Link key={cap} href={`/idees-cadeaux?moins=${cap}`} prefetch={false}>Moins de {cap} €</Link>)}
      </div>
    </nav>
    <section className={styles.todaySelection} aria-labelledby="today-title"><div className={styles.conversionSection}>
      <div className={styles.conversionHeading}><div><p className={styles.eyebrow}>La sélection Bons Plans Mania</p><h1 id="today-title">À ne pas manquer <em>aujourd’hui</em></h1></div><Link href="/bons-plans-en-cours">Tous les bons plans →</Link></div>
      <OfferCards articles={highlights} /></div>
    </section>
    <div className={styles.conversionPartner} id="partenaire-a-la-une">
      <FeaturedPartner partner={campaign} initiallyActive={false} />
    </div>
    {highlights.length>=6 && <ProzisOffer place="after" />}
    {picks.length > 0 && <DailySelections initialTime={initialTime} pool={picks.map(({reserve, meta: {slug, date, endDate, title, image}}) =>
      ({reserve, slug, date, endDate, title, image}))} />}
    <nav className={styles.recipientLinks} aria-label="Idées cadeaux par destinataire">
      <strong>Un cadeau pour qui ?</strong>
      {GIFT_RECIPIENTS.map(recipient => <Link key={recipient} href={`/idees-cadeaux?pour=${encodeURIComponent(recipient)}`} prefetch={false}>{recipient}</Link>)}
    </nav>
    {groups.length>0 && <section className={styles.conversionSection} aria-labelledby="merchant-title">
      <div className={styles.conversionHeading}><h2 id="merchant-title">Chez nos marchands</h2></div>
      <div className={styles.merchantGrid}>{groups.map(({merchant,items}) => {
        if (merchant.match === "prozis" && !items.length) {
          return <article className={styles.merchantBlock} key={merchant.name}>
            <h3>Prozis</h3>
            <ProzisMerchantOffer />
            <Link className={styles.merchantAll} href={merchant.href}>Voir toutes les offres Prozis →</Link>
          </article>;
        }
        const list = <ul>{items.map(a => (
          <li key={a.meta.slug}>
            <a className={styles.merchantOfferLink} {...offerLink(a.meta, hasHomeDestination(a), "home_merchant")}>
              <Image src={a.meta.image} alt="" width={64} height={64} loading="lazy" />
              <span className={styles.merchantOfferCopy}>
                <span className={styles.merchantOfferTitle}>{cardTitle(a)}</span>
                <span className={styles.merchantOfferPrice}>
                  {merchant.match === "prozis" && !recentObservation(a.content, "Prozis") ? "Voir le produit →" : <CardPrice article={a} />}
                </span>
              </span>
            </a>
          </li>
        ))}</ul>;
        return <article className={styles.merchantBlock} key={merchant.name}>
          <h3>{merchant.name}</h3>
          {merchant.match === "carrefour"
            ? <CarrefourMerchantOffer
                due={items[0] ? carrefourDeadline(items[0], new Date(initialTime)) : 0}
                fallback={carrefourPost && <ul><li>
                  <Link className={`${styles.merchantOfferLink} ${styles.carrefourPost}`} href={`/article/${carrefourPost.meta.slug}`}>
                    <Image src={carrefourPost.meta.image} alt="" width={100} height={100} />
                    <span className={styles.merchantOfferCopy}>
                      <span className={styles.merchantOfferTitle}>{withoutAmount(carrefourPost.meta.productHeading?.title || carrefourPost.meta.title)}</span>
                      <span className={styles.merchantOfferPrice}>Voir le bon plan →</span>
                    </span>
                  </Link>
                </li></ul>}
              >{list}</CarrefourMerchantOffer>
            : list}
          <Link className={styles.merchantAll} href={merchant.href}>Voir toutes les offres {merchant.name} →</Link></article>;
      })}</div>
    </section>}
  </>;
}

function OfferCards({ articles, emptyMessage }: { articles: Article[]; emptyMessage?: string }) {
  if (!articles.length) return <p className={styles.emptyOfferPanel}>{emptyMessage} <Link href="/bons-plans-en-cours">Voir les bons plans en cours →</Link></p>;
  return <TodayRail candidates={articles.map(({meta,content}) => ({
    asin: meta.amazonAsin,
    due: meta.amazonAsin ? (meta.endDate ? Date.parse(meta.endDate + "T23:59:59+01:00") : undefined)
      : reviewDue(meta.priceReview?.checked ?? observedDate(content.replace(/\| (?:Offre|Panier Prozis) du /gi,"| Relevé du ")), meta.merchant || "", meta.endDate),
  }))}>{articles.map((article,index)=>{
    const {meta}=article;
    const copy=todayCopy(article);
    const heading = meta.productHeading ?? (copy.show && !copy.title.includes("€")
      ? { title: copy.title, merchant: "", detail: "", intro: "" }
      : undefined);
    const direct=hasHomeDestination(article, copy.primaryOffer) && !copy.internal;
    const link=offerLink(meta,direct,"home_highlight");
    return <article className={styles.todayCard} key={meta.slug}>
      <div className={styles.todayTop}>
        {(meta.image || meta.amazonAsin) && <a {...link} className={styles.todayPhoto}>
          <AmazonProductImage asin={meta.amazonAsin} fallbackSrc={copy.photo} alt={meta.imageAlt || copy.title} priority={index===0} sizes="(max-width:640px) 90vw, 180px" objectFit="contain" padding="4px" />
        </a>}
        <div><span>{copy.merchant}</span><h2><a {...link}>{heading ? <HomeOfferPrice mode="title" heading={heading} asin={copy.show ? meta.amazonAsin : undefined} deal={meta.deal} price={copy.show && !meta.amazonAsin ? meta.price : undefined} /> : copy.title}</a></h2>
          {copy.hint && <p>{copy.hint}</p>}
        </div>
      </div>
      <div className={styles.todayBuy}>
        <div>{copy.show && <HomeOfferPrice heading={heading} mode="price" asin={meta.amazonAsin} deal={meta.deal} price={meta.amazonAsin?undefined:meta.price} originalPrice={copy.before} referenceLabel={meta.referenceLabel} />}</div>
        <a {...link}>{direct ? (copy.action === "Voir les détails" ? "Voir l’offre ↗" : copy.action + " ↗") : copy.action}</a>
      </div>
      <footer>{copy.note && <span>{copy.note}</span>}
        {direct && <Link href={`/article/${meta.slug}`}>Détails et conditions</Link>}
      </footer>
    </article>;
  })}</TodayRail>;
}
