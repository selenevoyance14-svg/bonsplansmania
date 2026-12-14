import {cardFields} from "@/lib/card-fields";
import CarrefourOffer from "./CarrefourOffer";
import styles from "./carrefour.module.css";
import { offerHasEnded } from "@/lib/deal-archive";
import Link from "next/link";
import { ChevronRight, Sparkles } from "lucide-react";
import Header from "@/app/components/Header";
import BrandFilter from "@/app/components/BrandFilter";
import StickyAdMobile from "@/app/components/StickyAdMobile";
import { getAllArticles, isEffectivelyExpired, expiresSoon, type Article } from "@/lib/articles";
import { ALL_DEAL_BRANDS } from "@/lib/brand-filters";
import { parsePrice } from "@/lib/price";
import { FEATURED_PARTNER, isFeaturedPartnerActive } from "@/lib/featured-partner";

export type Selection = "partner" | "carrefour" | "coupons" | "refund" | "leclerc" | "small";

const featuredPartnerActive = isFeaturedPartnerActive(FEATURED_PARTNER, new Date());
const currentPartnerBrand = featuredPartnerActive ? FEATURED_PARTNER.brandName : "Carrefour";
const currentPartnerMerchant = featuredPartnerActive ? FEATURED_PARTNER.merchant : "carrefour";

const selections: Record<Selection, { label: string; title: string; description: string; showInNav?: boolean }> = {
  partner: {
    label: "Offres partenaire",
    title: `Toutes les offres ${currentPartnerBrand} du moment`,
    description: `Les offres prioritaires de ${currentPartnerBrand}, sélectionnées et expliquées clairement.`,
  },
  carrefour: {
    label: "Offres Carrefour",
    title: "Toutes les offres Carrefour du moment",
    description: "Promotions, remises immédiates et avantages crédités sur la carte Carrefour, avec les conditions de chaque offre.",
  },
  coupons: {
    label: "Coupons Amazon",
    title: "Tous les coupons Amazon à cocher",
    description: "Les offres Amazon dont le prix baisse après avoir coché le coupon, avec le véritable prix final indiqué.",
  },
  refund: {
    label: "Remboursé / cagnotté",
    title: "Toutes les offres remboursées ou cagnottées",
    description: "Les offres qui permettent de récupérer tout ou partie du prix en remboursement ou sur une carte fidélité.",
  },
  leclerc: {
    label: "Offres E.Leclerc",
    title: "Toutes les offres E.Leclerc du moment",
    description: "Promotions, remises immédiates et avantages crédités sur la carte E.Leclerc, avec les conditions de chaque offre.",
  },
  small: {
    label: "Moins de 20 €",
    title: "Toutes les offres à moins de 20 €",
    description: "Les petits prix réellement exploitables, sans codes abstraits ni remises sans prix final.",
    showInNav: false,
  },
};

const carrefourImages: Record<string,string> = {
  "carrefour-lenovo-ideapad-slim-3-83rr00mjfr": "/images/articles/carrefour-lenovo-83rr00mjfr.jpg",
  "carrefour-tireuse-biere-seb-beertender-yy5963fd": "/images/articles/carrefour-seb-yy5963fd.jpg",
};

function isRefundArticle(article: Article) {
  const searchable = [article.meta.title, article.meta.description, article.meta.price, ...(article.meta.tags ?? [])].join(" ");
  return /100\s*%\s*(?:rembours|cagnott|crédit)|rembours|cagnott|crédité.+carte|carte.+crédité/i.test(searchable);
}

function isCarrefourArticle(article: Article) {
  const searchable = [article.meta.title, article.meta.description, article.meta.affiliateUrl, ...(article.meta.tags ?? [])].join(" ");
  return /carrefour/i.test(searchable);
}

function isLeclercArticle(article: Article) {
  const searchable = [article.meta.title, article.meta.description, article.meta.affiliateUrl, ...(article.meta.tags ?? [])].join(" ");
  return /e\.?\s*leclerc|leclerc/i.test(searchable);
}

function isPartnerArticle(article: Article, merchant: string) {
  const searchable = [article.meta.title, article.meta.description, article.meta.affiliateUrl, ...(article.meta.tags ?? [])].join(" ");
  return searchable.toLocaleLowerCase("fr-FR").includes(merchant.toLocaleLowerCase("fr-FR"));
}

function matchesSelection(article: Article, selection: Selection) {
  const hasCoupon = article.meta.tags?.some((tag) => tag.toLocaleLowerCase("fr-FR") === "coupon-amazon");
  if (selection === "partner") return isPartnerArticle(article, currentPartnerMerchant);
  if (selection === "carrefour") return isCarrefourArticle(article);
  if (selection === "coupons") return hasCoupon;
  if (selection === "refund") return isRefundArticle(article);
  if (selection === "leclerc") return isLeclercArticle(article);
  if (selection === "small") {
    const amount = parsePrice(article.meta.price).nowAmount;
    return article.meta.category !== "code-promo"
      && !hasCoupon
      && !/^\s*[-−]/.test(article.meta.price ?? "")
      && !/code promo/i.test(article.meta.title)
      && amount !== undefined
      && amount > 0
      && amount <= 20;
  }
  return false;
}

const selectionHrefs: Record<Selection, string> = {
  partner: "/offres-du-jour/partenaire",
  carrefour: "/offres-du-jour/carrefour",
  coupons: "/offres-du-jour/coupons",
  refund: "/offres-du-jour/rembourse",
  leclerc: "/offres-du-jour/leclerc",
  small: "/offres-du-jour/moins-de-20-euros",
};

export function OffersSelectionPage({ selection }: { selection: Selection }) {
  const current = selections[selection];
  const carrefour = selection === "carrefour";
  const articles = getAllArticles()
    .filter((article) => !isEffectivelyExpired(article.meta))
    .filter((article) => ["bon-plan", "bon-plan-beaute", "box-beaute", "code-promo", "calendrier-avent"].includes(article.meta.category))
    .filter((article) => matchesSelection(article, selection))
    .filter(({meta}) => !carrefour || (!meta.archiveOnly && !offerHasEnded(meta.endDate) && (!meta.merchant || /carrefour/i.test(meta.merchant))))
    .sort((a, b) => new Date(b.meta.updated ?? b.meta.date).getTime() - new Date(a.meta.updated ?? a.meta.date).getTime());

  const cards = articles.map((article) => ({
    slug: article.meta.slug,
    title: article.meta.title,
    description: article.meta.description,
    date: article.meta.updated ?? article.meta.date,
    image: carrefour ? carrefourImages[article.meta.slug] ?? article.meta.image : article.meta.image,
    imageAlt: article.meta.imageAlt,
    category: article.meta.category,
    categoryLabel: selection === "partner" ? `Offre ${currentPartnerBrand}` : selection === "carrefour" ? "Offre Carrefour" : selection === "coupons" ? "Coupon Amazon" : selection === "refund" ? "Remboursé / cagnotté" : selection === "leclerc" ? "Offre E.Leclerc" : selection === "small" ? "Moins de 20 €" : "Bon plan",
    categoryColor: article.meta.category === "code-promo" ? "code-promo" : "bon-plan",
    readingTime: article.meta.readingTime,
    expired: false,
    expiresSoon: expiresSoon(article.meta),
    endDate: article.meta.endDate,
    featured: article.meta.featured,
    tags: article.meta.tags,
    price: article.meta.price,
    ...cardFields(article),
    affiliateUrl: carrefour ? undefined : article.meta.affiliateUrl,
  }));

  const navigation = <nav aria-label="Types d’offres" style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginTop: "22px" }}>
              {(Object.entries(selections) as [Selection, typeof selections[Selection]][]).filter(([, item]) => item.showInNav !== false).map(([key, item]) => (
                <Link
                  key={key}
                  href={selectionHrefs[key]}
                  aria-current={key === selection ? "page" : undefined}
                  style={{ padding: "9px 14px", borderRadius: "999px", border: `1px solid ${key === selection ? "#7D293D" : "#D9D2C8"}`, background: key === selection ? "#7D293D" : "#fff", color: key === selection ? "#fff" : "#514A45", fontSize: "0.78rem", fontWeight: 800, textDecoration: "none" }}
                >
                  {item.label}
                </Link>
              ))}
            </nav>;
  return (
    <>
      <Header activePage="/bons-plans-en-cours" />
      <main>
        <section className="category-header" style={carrefour ? {paddingBlock:16} : undefined}>
          <div className="container">
            <nav className="breadcrumbs">
              <Link href="/">Accueil</Link>
              <ChevronRight size={12} style={{ margin: "0 4px", opacity: 0.5 }} />
              <span>Offres du jour{carrefour && " / Carrefour"}</span>
            </nav>
            <h1 style={{ fontSize: "clamp(1.7rem,4vw,2.25rem)", fontWeight: 800, marginBottom: "9px" }}>
              <Sparkles size={24} style={{ display: "inline", verticalAlign: "middle", marginRight: "9px", color: "#7D293D" }} />
              {carrefour ? "Carrefour" : current.title}
            </h1>
            <p style={{ color: "var(--muted-foreground)", maxWidth: "760px" }}>{carrefour ? `Bons plans, promos et avantages Club Carrefour · ${cards.length} offres` : current.description}</p>
            {!carrefour && navigation}
          </div>
        </section>

        {carrefour && <CarrefourOffer />}
        <section className="section" style={carrefour ? {paddingTop:0} : undefined}>
          <div className="container">
            {!carrefour && <div className="section-title" style={{ marginBottom: "22px" }}>
              <h2>{articles.length} offre{articles.length > 1 ? "s" : ""} actuellement disponible{articles.length > 1 ? "s" : ""}</h2>
              <p>Les articles sont classés par date de vérification, du plus récent au plus ancien.</p>
            </div>}
            {cards.length > 0 ? (
              carrefour ? <div className={styles.catalog}>
                <BrandFilter carrefour articles={cards} brands={ALL_DEAL_BRANDS.filter(b=>!b.key.startsWith("carrefour"))}
                  sortBrandsBy="alpha" productTypes={categories} productTypeAllLabel="Toutes les catégories" productTypeAriaLabel="Catégorie" />
              </div> : <BrandFilter articles={cards} brands={ALL_DEAL_BRANDS} sortBrandsBy="alpha" />
            ) : (
              <p>Aucune offre disponible dans cette sélection pour le moment.</p>
            )}
            {carrefour && navigation}
          </div>
        </section>
      </main>
      <StickyAdMobile />
    </>
  );
}

const categories = [
  {key:"courses",label:"Courses",keywords:["chocolat","café","alimentaire","épicerie","surgelé","lessive","saumon","fromage","biscuits","boisson","huile d’olive","rayon frais"]},
  {key:"jouets",label:"Jeux et jouets",keywords:["jouet","poupée","lego","playmobil","figurine","peluche","puzzle","jeu de société","barbie"]},
  {key:"maison",label:"Maison et cuisine",keywords:["décoration","mobilier","cuisine","meuble","linge","poêle","casserole","matelas","couette","vaisselle"]},
  {key:"electro",label:"Électroménager",keywords:["électroménager","aspirateur","friteuse","air fryer","airfryer","cafetière","machine à café","blender","lave-linge","réfrigérateur"]},
  {key:"tech",label:"High-tech",keywords:["high-tech","smartphone","ordinateur","tablette tactile","écouteurs","téléviseur","bluetooth","gaming","console de jeux"]},
  {key:"beaute",label:"Beauté et hygiène",keywords:["beauté","maquillage","parfum","shampooing","shampoing","rasoir","dentifrice","brosse à dents"]},
  {key:"bebe",label:"Bébé",keywords:["bébé","poussette","puériculture","biberon","couches"]},
  {key:"loisirs",label:"Sport et plein air",keywords:["sport","vélo","trottinette","camping","jardin","barbecue","piscine"]},
];
