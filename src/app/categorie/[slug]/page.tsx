import { adventCard, isAdventCategory } from "@/lib/advent-card";
import {hasDirectMerchantCta} from "@/lib/article-commerce";
import {newestFirst} from "@/lib/card-order";
import { ContestCatalogue } from "@/app/components/Contests";
import { TestCatalogue } from "@/app/components/TestCampaign";
import {cardFields} from "@/lib/card-fields";
import { getArticlesByCategory, isEffectivelyExpired, expiresSoon } from "@/lib/articles";
import Header from "@/app/components/Header";
import LoadMoreGrid from "@/app/components/LoadMoreGrid";
import BrandFilter from "@/app/components/BrandFilter";
import { ALL_DEAL_BRANDS, BOX_BEAUTE_BRANDS } from "@/lib/brand-filters";
import type { Metadata } from "next";
import { Archive, ChevronRight, Tag, Gift, Trophy, ShoppingBag, Calendar, TreePine, FlaskConical, Ticket, Sparkles, type LucideIcon } from "lucide-react";
import { notFound } from "next/navigation";
import AdBlock from "@/app/components/AdBlock";
import StickyAdMobile from "@/app/components/StickyAdMobile";
import { getAdventCalendarUniverses } from "@/lib/advent-calendar-universe";

const categoryLabels: Record<string, { label: string; color: string }> = {
  "bon-plan":         { label: "Bon Plan",              color: "bon-plan" },
  "bon-plan-beaute":  { label: "Bon Plan",              color: "bon-plan" },
  "test-gratuit":     { label: "Test Gratuit",          color: "test-gratuit" },
  "test-avis":        { label: "Test & Avis",           color: "test-avis" },
  "comparatif":       { label: "Comparatif",             color: "test-avis" },
  "concours":         { label: "Concours",              color: "concours" },
  "box-beaute":       { label: "Box Beauté",            color: "box-beaute" },
  "beaute":           { label: "Beauté",                color: "beaute" },
  "selection":        { label: "Beauté",                color: "beaute" },
  "calendrier-avent": { label: "Calendrier de l'Avent", color: "calendrier-avent" },
  "code-promo":       { label: "Code Promo",            color: "code-promo" },
};

const ADVENT_CALENDAR_UNIVERSES = [
  {
    key: "beaute",
    label: "Beauté",
    keywords: ["beauté", "cosmétique", "maquillage", "soin", "parfum", "skincare", "vernis", "nuxe", "clarins", "rituals", "lookfantastic", "blissim", "weleda"],
  },
  {
    key: "enfant",
    label: "Enfant",
    keywords: ["enfant", "kids", "junior", "fille", "garçon", "bébé", "disney", "pat patrouille", "gabby", "licorne"],
  },
  {
    key: "jouets-loisirs",
    label: "Jouets & loisirs",
    keywords: ["jouet", "lego", "playmobil", "figurine", "puzzle", "jeu", "pokemon", "barbie", "hot wheels", "créatif"],
  },
  {
    key: "gourmand",
    label: "Chocolat & gourmandises",
    keywords: ["chocolat", "confiserie", "bonbon", "gourmand", "biscuit", "thé", "café", "alimentaire"],
  },
  {
    key: "homme",
    label: "Homme",
    keywords: ["homme", "grooming", "barbe", "rasage"],
  },
  {
    key: "maison-bien-etre",
    label: "Maison & bien-être",
    keywords: ["maison", "bougie", "décoration", "bien-être", "aromathérapie", "huiles essentielles"],
  },
  {
    key: "animaux",
    label: "Animaux",
    keywords: ["animal", "animaux", "chien", "chat"],
  },
];

const CONTEST_MECHANICS = [
  {
    key: "instant-gagnant",
    label: "Instants gagnants",
    keywords: [],
  },
  {
    key: "tirage-au-sort",
    label: "Tirages au sort",
    keywords: [],
  },
];

const INSTANT_WIN_PATTERN = /instant(?:s)?[ -]?gagnant(?:s)?|100\s*%\s*gagnant|gagn(?:e|ez|er)[a-zà-ÿ ]{0,20}immédiatement|résultat immédiat|roue gagnante|ticket gagnant|jeu à gratter/i;
const DRAW_PATTERN = /tirage au sort|tiré(?:e|s|es)? au sort|gagnant(?:e|s|es)? (?:sera|seront) (?:désigné|désignés|sélectionné|sélectionnés)/i;

function getContestMechanics(article: { title: string; description: string; tags?: string[] }): string[] {
  const searchableText = [article.title, article.description, ...(article.tags || [])].join(" ");
  const mechanics: string[] = [];
  if (INSTANT_WIN_PATTERN.test(searchableText)) mechanics.push("instant-gagnant");
  if (DRAW_PATTERN.test(searchableText)) mechanics.push("tirage-au-sort");

  // La grande majorité des concours classiques se terminent par un tirage.
  // Quand aucune mécanique instantanée n'est annoncée, ils restent donc
  // accessibles dans le filtre « Tirages au sort ».
  return mechanics.length > 0 ? mechanics : ["tirage-au-sort"];
}


export async function generateStaticParams() {
  return ["guide", "bon-plan", "test-gratuit", "test-avis", "test-produit", "comparatif", "beaute", "selection", "concours", "box-beaute", "calendrier", "calendrier-avent", "code-promo"].map((slug) => ({ slug }));
}

interface PageProps { params: Promise<{ slug: string }>; }

const categoryConfig: Record<string, { label: string; Icon: LucideIcon; desc: string; seoTitle: string; seoDesc: string; color: string }> = {
  "guide": { label: "Guides pratiques", Icon: Sparkles, desc: "Cuisine, maison et économies : nos conseils pratiques au quotidien", seoTitle: "Guides pratiques : cuisine, maison et économies", seoDesc: "Retrouvez nos guides pratiques pour cuisiner, organiser la maison et faire des économies au quotidien.", color: "bon-plan" },
  // seoTitle : raccourcis < 60 chars (suppression du suffixe "— Bons Plans Mania" déjà présent dans le siteName)
  // Cette page rassemble TOUS les bons plans, tous univers confondus (2 900+
  // articles : beauté, bébé, maison, tech, mode, papeterie…). Son seoTitle
  // annonçait « Bons Plans Beauté », ce qui la mettait en concurrence avec
  // /bons-plans-beaute tout en affichant des cahiers et des sacs à dos.
  // Elle se présente désormais pour ce qu'elle est : le sommaire général.
  "bon-plan":         { label: "Bons Plans",             Icon: Tag,          desc: "Toutes les réductions et promos du moment, tous univers confondus", seoTitle: "Tous nos bons plans : beauté, maison, bébé et tech", seoDesc: "Toutes nos réductions et promos du moment, tous univers confondus : beauté, bébé, maison, tech et mode. Chaque offre indique son prix et sa date de vérification.", color: "bon-plan" },
  "test-produit":     { label: "Tests Produits",           Icon: FlaskConical, desc: "Tests produits gratuits et avis détaillés", seoTitle: "Tests produits : tests gratuits et avis détaillés", seoDesc: "Tous nos tests produits : les tests gratuits ouverts (Trustt, Sampleo, ConsoBaby, Blissim) et nos avis détaillés. Beauté, bébé, maison, alimentaire.", color: "test-gratuit" },
  "test-gratuit":     { label: "Tests Gratuits",          Icon: Gift,         desc: "Découvrez les campagnes de tests produits gratuits : profils recherchés, dates limites et conditions pour envoyer votre candidature.", seoTitle: "Tests produits gratuits : campagnes et candidatures", seoDesc: "Découvrez les campagnes de tests produits : dates limites, profils recherchés, conditions de participation et lien pour candidater gratuitement.", color: "test-gratuit" },
  "test-avis":        { label: "Tests & Avis",            Icon: FlaskConical, desc: "Tests réellement effectués et analyses détaillées de produits", seoTitle: "Tests et avis produits : essais et analyses détaillées", seoDesc: "Découvrez nos tests réellement effectués et nos analyses de produits : utilisation, composition, avantages, limites et conseils avant achat.", color: "test-avis" },
  "comparatif":       { label: "Comparatifs",             Icon: FlaskConical, desc: "Des comparatifs et guides d'achat pour choisir selon tes besoins", seoTitle: "Comparatifs produits et guides d'achat 2026", seoDesc: "Comparez les produits selon leurs caractéristiques, usages, prix constatés, avantages et limites : beauté, maison, bébé, high-tech et loisirs.", color: "test-avis" },
  "concours":         { label: "Concours",                Icon: Trophy,       desc: "Retrouvez les jeux concours, instants gagnants et tirages au sort : lots annoncés, dates limites et conditions de participation.", seoTitle: "Jeux concours, instants gagnants et tirages au sort", seoDesc: "Retrouvez les jeux concours et instants gagnants : lots, dates limites, modalités et éventuelle obligation d’achat à vérifier avant de participer.", color: "concours" },
  "box-beaute":       { label: "Box Beauté",              Icon: ShoppingBag,  desc: "Offres, contenus et conditions des box beauté du moment", seoTitle: "Box beauté 2026 : offres, prix et comparatif", seoDesc: "Comparez les box beauté 2026 : prix datés, contenu, valeur annoncée, abonnement et conditions de résiliation. Offres Glowria, Blissim et Prescription Lab.", color: "box-beaute" },
  "beaute":           { label: "Guides & Tests Beauté",    Icon: Sparkles,     desc: "Tutos, guides, avis et tests sur les produits beauté, soins et bien-être", seoTitle: "Beauté : guides, avis et tests produits", seoDesc: "Tutos maquillage, routines skincare, guides huiles essentielles, tests de marques (Nuxe, Weleda, Clarins, Foreo) et avis produits. Toute la beauté en un seul hub.", color: "beaute" },
  "selection":        { label: "Sélection",               Icon: Calendar,     desc: "Nos coups de cœur et sélections du moment", seoTitle: "Sélections Beauté : Nos Coups de Cœur", seoDesc: "Nos sélections et coups de cœur beauté du moment. Les meilleurs produits testés et approuvés par la rédaction, à prix doux.", color: "selection" },
  "calendrier":       { label: "Calendrier",              Icon: Calendar,     desc: "Calendriers beauté et coffrets à saisir", seoTitle: "Calendriers Beauté : Offres et Coffrets", seoDesc: "Calendriers beauté et coffrets à saisir. Les meilleures offres sur les calendriers des grandes marques beauté.", color: "calendrier" },
  "calendrier-avent": { label: "Calendrier de l'Avent",  Icon: TreePine,     desc: "Les meilleurs calendriers de l'Avent du moment", seoTitle: "Calendriers de l'Avent : comparatif, prix et contenu", seoDesc: "Les meilleurs calendriers de l'Avent : beauté, gourmandise, enfants. Comparatif, prix, contenu détaillé et codes promo pour les acheter moins cher.", color: "calendrier-avent" },
  "code-promo":       { label: "Codes Promo",             Icon: Ticket,       desc: "Les codes promo et réductions du moment, toutes marques", seoTitle: "Codes promo et réductions du moment, toutes marques", seoDesc: "Tous les codes promo du moment, toutes marques et tous univers : beauté, mode, maison, alimentaire. Validité et conditions indiquées sur chaque code.", color: "code-promo" },
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const cat = categoryConfig[slug];
  if (!cat) return {};
  if (slug === "calendrier") {
    return {
      title: cat.seoTitle,
      description: cat.seoDesc,
      alternates: { canonical: "https://bonsplansmania.fr/categorie/calendrier-avent" },
      robots: { index: false, follow: true },
    };
  }
  return {
    title: cat.seoTitle,
    description: cat.seoDesc,
    alternates: { canonical: `https://bonsplansmania.fr/categorie/${slug}` },
    openGraph: {
      title: cat.seoTitle,
      description: cat.seoDesc,
      url: `https://bonsplansmania.fr/categorie/${slug}`,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: cat.seoTitle,
      description: cat.seoDesc,
    },
  };
}

export default async function CategoryPage({ params }: PageProps) {
  const { slug } = await params;
  const cat = categoryConfig[slug];
  if (!cat) notFound();

  // Pages parentes : elles n'ont pas d'article à elles, elles agrègent leurs
  // sous-catégories. Sans ça, /categorie/calendrier s'affichait « 0 article »
  // alors que calendrier-avent en compte plusieurs (constaté le 02/08/2026).
  const PARENT_CATEGORIES: Record<string, string[]> = {
    "test-produit": ["test-gratuit", "test-avis"],
    "calendrier": ["calendrier-avent"],
  };
  const children = PARENT_CATEGORIES[slug];
  const articles = children
    ? children
        .flatMap((c) => getArticlesByCategory(c))
        .sort((a, b) => new Date(b.meta.date).getTime() - new Date(a.meta.date).getTime())
    : getArticlesByCategory(slug);

  if(slug==="bon-plan") articles.sort((a,b)=>newestFirst(a.meta,b.meta));
  const cards = articles.map((a) => {
    if (isAdventCategory(slug)) return {
      ...adventCard(a),
      productTypes: getAdventCalendarUniverses(a.meta),
    };
    const cl = categoryLabels[a.meta.category];
    const fields = cardFields(a);
    const priceInTitle = slug === "box-beaute" && !isEffectivelyExpired(a.meta);
    const heading = fields.productHeading;
    if (priceInTitle && heading && a.meta.price) {
      // Garder la valeur du parrainage distincte du prix de l’abonnement.
      const referral = heading.title.match(/ et (parrainage de .*€.*)$/i);
      if (referral && /^\d+[,.]?\d*\s*€/.test(a.meta.price)) {
        fields.productHeading = {
          ...heading,
          title: heading.title.slice(0, referral.index),
          detail: [heading.detail, referral[1]].filter(Boolean).join(" · "),
        };
      } else if (/première box$/i.test(heading.title) && /€ la première box/i.test(a.meta.price)) {
        fields.productHeading = { ...heading, title: heading.title.replace(/\s*:\s*première box$/i, "") };
      }
    }
    return {
      slug: a.meta.slug,
      title: a.meta.title,
      description: a.meta.description,
      date: a.meta.date,
      image: a.meta.image,
      imageAlt: a.meta.imageAlt,
      category: a.meta.category,
      categoryLabel: cl?.label ?? a.meta.category,
      categoryColor: cl?.color ?? a.meta.category,
      readingTime: a.meta.readingTime,
      expired: isEffectivelyExpired(a.meta),
      expiresSoon: expiresSoon(a.meta),
      endDate: a.meta.endDate,
      featured: a.meta.featured,
      tags: a.meta.tags,
      price: a.meta.price,
      ...fields,
      priceInTitle: priceInTitle || undefined,
      affiliateUrl: a.meta.affiliateUrl,
      direct: slug==="bon-plan" && a.meta.affiliateAlias && hasDirectMerchantCta(a.meta) ? "/go/"+a.meta.affiliateAlias : undefined,
      productTypes: slug === "concours"
        ? getContestMechanics({
            title: a.meta.title,
            description: a.meta.description,
            tags: a.meta.tags,
          })
        : undefined,
    };
  });

  // Catégories où les filtres sont utiles (avec prix / marques / remises)
  // Filtres : liste blanche dédiée par catégorie (box-beaute, bon-plan)
  const useBoxFilter = slug === "box-beaute";
  const useBonPlanFilter = slug === "bon-plan";
  const useAdventFilter = isAdventCategory(slug);
  const useContestFilter = slug === "concours";
  // Tri seul (sans dropdown marques) pour faciliter le nettoyage des vieilles entrées
  const useSortOnlyFilter = ["test-produit", "test-gratuit", "test-avis"].includes(slug);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: cat.label,
          description: cat.desc,
          url: `https://bonsplansmania.fr/categorie/${slug}`,
          mainEntity: {
            "@type": "ItemList",
            numberOfItems: articles.length,
            itemListElement: articles.slice(0, 10).map((a, i) => ({
              "@type": "ListItem",
              position: i + 1,
              url: `https://bonsplansmania.fr/article/${a.meta.slug}`,
              name: a.meta.title,
            })),
          },
        }) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Accueil", item: "https://bonsplansmania.fr" },
            { "@type": "ListItem", position: 2, name: cat.label },
          ],
        }) }}
      />
      <Header />
      {slug==="concours" ? <ContestCatalogue items={articles.flatMap(({meta})=>meta.contest?[meta.contest]:[])}/> : slug==="test-gratuit" ? <TestCatalogue items={articles.flatMap(({meta})=>meta.campaign?[meta.campaign]:[])} /> : <main>
        <section className="category-header">
          <div className="container">
            <nav className="breadcrumbs">
              <a href="/">Accueil</a>
              <ChevronRight size={12} style={{ margin: "0 4px", opacity: 0.5 }} />
              <span><cat.Icon size={12} style={{ display: "inline", verticalAlign: "middle", marginRight: "4px" }} />{cat.label}</span>
            </nav>
            <h1 style={{ fontSize: "2rem", fontWeight: 800, marginBottom: "8px" }}>
              <cat.Icon size={22} style={{ display: "inline", verticalAlign: "middle", marginRight: "8px" }} />{cat.label}
            </h1>
            <p style={{ color: "var(--muted-foreground)" }}>
              {cat.desc} — {articles.length} article{articles.length > 1 ? "s" : ""}
            </p>
            {slug === "beaute" && (
              <a
                href="/guide-solaires-2026"
                style={{ display: "inline-flex", flexDirection: "column", gap: "6px", marginTop: "16px", padding: "16px 20px", borderRadius: "8px", background: "#FFF7E6", color: "#7C4A03", textDecoration: "none", border: "1px solid #F3D79C" }}
              >
                <strong>Guide des solaires : comparer les protections SPF</strong>
                <span>Visage, corps, bébé et enfant : retrouvez la sélection selon vos besoins et votre budget. →</span>
              </a>
            )}
            {slug === "bon-plan" && (
              <a
                href="/archives/bons-plans"
                style={{ display: "inline-flex", alignItems: "center", gap: "7px", marginTop: "16px", padding: "10px 18px", borderRadius: "2px", background: "#7F1D1D", color: "white", fontWeight: 800, fontSize: "0.9rem", textDecoration: "none" }}
              >
                <Archive size={15} /> Consulter les bons plans terminés
              </a>
            )}
            {slug === "concours" && (
              <a
                href="/calendriers-de-l-avent-concours-2026"
                style={{ display: "inline-flex", alignItems: "center", gap: "7px", marginTop: "16px", padding: "10px 18px", borderRadius: "2px", background: "#991B1B", color: "white", fontWeight: 800, fontSize: "0.9rem", textDecoration: "none" }}
              >
                <TreePine size={15} /> Calendriers de l’Avent concours 2026
              </a>
            )}
            {slug === "test-produit" && (
              <div style={{ display: "flex", gap: "12px", marginTop: "16px", flexWrap: "wrap" }}>
                <a href="/categorie/test-gratuit" style={{ display: "inline-flex", alignItems: "center", gap: "6px", padding: "9px 18px", borderRadius: "2px", background: "#E4EFEA", color: "#1F6D58", fontWeight: 700, fontSize: "0.88rem", textDecoration: "none", border: "1px solid #BFD6CC" }}>
                  <Gift size={14} /> Tests Gratuits
                </a>
                <a href="/categorie/test-avis" style={{ display: "inline-flex", alignItems: "center", gap: "6px", padding: "9px 18px", borderRadius: "2px", background: "#ECE6F0", color: "#5E416F", fontWeight: 700, fontSize: "0.88rem", textDecoration: "none", border: "1px solid #D4C7DB" }}>
                  <FlaskConical size={14} /> Tests & Avis
                </a>
              </div>
            )}
          </div>
        </section>


        <section className="section">
          <div className="container">
            {articles.length === 0 ? (
              <p style={{ textAlign: "center", color: "var(--muted-foreground)", padding: "64px 0" }}>
                Aucun article dans cette catégorie pour le moment.
              </p>
            ) : useBoxFilter ? (
              <BrandFilter articles={cards} brands={BOX_BEAUTE_BRANDS} />
            ) : useBonPlanFilter ? (
              <BrandFilter articles={cards} brands={ALL_DEAL_BRANDS} sortBrandsBy="alpha" />
            ) : useAdventFilter ? (
              <BrandFilter articles={cards} brands={[]} offerDetailsAtTop productTypes={ADVENT_CALENDAR_UNIVERSES} />
            ) : useContestFilter ? (
              <BrandFilter
                articles={cards}
                brands={[]}
                productTypes={CONTEST_MECHANICS}
                productTypeAllLabel="Tous les concours"
                productTypeAriaLabel="Filtrer par type de concours"
                adEvery={4}
              />
            ) : useSortOnlyFilter ? (
              <BrandFilter
                articles={cards}
                brands={[]}
                adEvery={4}
              />
            ) : (
              <LoadMoreGrid articles={cards} />
            )}

            {/* Pagination statique : lien vers les pages paginées pour que Google découvre tous les articles
                (le LoadMoreGrid charge en JS donc les articles 25+ sont invisibles dans le HTML statique) */}
            {articles.length > 24 && (
              <nav aria-label="Pagination" style={{ marginTop: "40px", display: "flex", justifyContent: "center", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                <span style={{ padding: "10px 16px", fontWeight: 600 }}>Page 1 sur {Math.ceil(articles.length / 24)}</span>
                <a href={`/categorie/${slug}/page/2`} rel="next" style={{ padding: "10px 16px", borderRadius: "10px", border: "1px solid var(--border, #e5e7eb)", textDecoration: "none", color: "inherit", display: "inline-flex", alignItems: "center", gap: "4px" }}>
                  Suivante <ChevronRight size={16} />
                </a>
              </nav>
            )}
          </div>
        </section>

        <section className="container" style={{ paddingTop: "0", paddingBottom: "24px" }}>
          <AdBlock format="in-article" collapseWhenEmpty />
        </section>
      </main>}

      <div data-nosnippet>
      <footer className="footer">
        <div className="container">
          <div className="footer-bottom">
            <p>© {new Date().getFullYear()} BonsPlansMania — Certains liens sont des liens affiliés.</p>
          </div>
        </div>
      </footer>
      </div>
      <StickyAdMobile />
    </>
  );
}
