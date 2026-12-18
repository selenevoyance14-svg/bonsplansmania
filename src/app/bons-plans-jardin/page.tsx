import {cardFields} from "@/lib/card-fields";
import { isJardinArticle } from "@/lib/jardin-article";
import { getAllArticles, isEffectivelyExpired } from "@/lib/articles";
import Header from "@/app/components/Header";
import BrandFilter from "@/app/components/BrandFilter";
import { JARDIN_BRANDS, JARDIN_PRODUCT_TYPES } from "@/lib/brand-filters";
import type { Metadata } from "next";
import { ChevronRight, TreePine } from "lucide-react";
import AdBlock from "@/app/components/AdBlock";

const categoryLabels: Record<string, { label: string; color: string }> = {
  "bon-plan":         { label: "Bon Plan",              color: "bon-plan" },
  "test-gratuit":     { label: "Test Gratuit",          color: "test-gratuit" },
  "test-avis":        { label: "Test & Avis",           color: "test-avis" },
  "concours":         { label: "Concours",              color: "concours" },
  "box-beaute":       { label: "Box Beauté",            color: "box-beaute" },
  "beaute":           { label: "Beauté",                color: "beaute" },
  "selection":        { label: "Sélection",             color: "selection" },
  "calendrier-avent": { label: "Calendrier de l'Avent", color: "calendrier-avent" },
  "code-promo":       { label: "Code Promo",            color: "code-promo" },
};

export const metadata: Metadata = {
  title: "Bons plans jardin et animaux : équipement et accessoires",
  description: "Retrouvez les offres jardin, piscine et animaux : tondeuses, barbecues, mobilier extérieur, croquettes et accessoires. Consultez les prix et conditions.",
  alternates: { canonical: "https://bonsplansmania.fr/bons-plans-jardin" },
  openGraph: {
    title: "Bons plans jardin et animaux : équipement et accessoires",
    description: "Retrouvez les offres jardin, piscine et animaux : tondeuses, barbecues, mobilier extérieur, croquettes et accessoires. Consultez les prix et conditions.",
    url: "https://bonsplansmania.fr/bons-plans-jardin",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Bons plans jardin et animaux : équipement et accessoires",
    description: "Retrouvez les offres jardin, piscine et animaux : tondeuses, barbecues, mobilier extérieur, croquettes et accessoires. Consultez les prix et conditions.",
  },
};

export default async function BonsPlansJardinPage() {
  const all = getAllArticles();
  const articles = all.filter((a) => !isEffectivelyExpired(a.meta) && isJardinArticle(a.meta));

  const cards = articles.map((a) => {
    const cl = categoryLabels[a.meta.category];
    const fields = cardFields(a);
    // A comparison can quote a minimum in its title and a different model in its metadata.
    const hasRange = fields.multipleOffers && /dès\s+[\d\s,.]+€/i.test(a.meta.title);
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
      expired: a.meta.expired,
      endDate: a.meta.endDate,
      tags: a.meta.tags,
      price: hasRange ? undefined : a.meta.price?.replace(/^à partir de\s+/i, "dès "),
      ...fields,
      priceInTitle: !a.meta.guide,
      affiliateUrl: a.meta.affiliateUrl,
    };
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "Bons plans jardin et animaux : équipement et accessoires",
          description: "Tous les bons plans jardin & animaux : robots tondeuse, robots piscine, barbecues, mobilier outdoor, outils jardinage, arbres à chat, litières, croquettes, colliers GPS animaux.",
          url: "https://bonsplansmania.fr/bons-plans-jardin",
          mainEntity: {
            "@type": "ItemList",
            numberOfItems: articles.length,
            itemListElement: articles.slice(0, 20).map((a, i) => ({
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
            { "@type": "ListItem", position: 2, name: "Coin Jardin & Animaux" },
          ],
        }) }}
      />
      <Header />
      <main>
        <section className="category-header">
          <div className="container">
            <nav className="breadcrumbs">
              <a href="/">Accueil</a>
              <ChevronRight size={12} style={{ margin: "0 4px", opacity: 0.5 }} />
              <span><TreePine size={12} style={{ display: "inline", verticalAlign: "middle", marginRight: "4px" }} />Coin Jardin & Animaux</span>
            </nav>
            <h1 style={{ fontSize: "2rem", fontWeight: 800, marginBottom: "8px" }}>
              <TreePine size={22} style={{ display: "inline", verticalAlign: "middle", marginRight: "8px", color: "#65a30d" }} />
              Bons plans jardin et animaux : équipement et accessoires
            </h1>
            <p style={{ color: "var(--muted-foreground)", maxWidth: "720px" }}>
              Tous les <strong>bons plans jardin, piscine et outdoor</strong> du moment : robots tondeuse, robots piscine, barbecues, mobilier de jardin, outils jardinage, nettoyeurs haute pression. <strong>Worx, Segway Navimow, AIPER, Wybot, Medoxa, EcoFlow, Black+Decker</strong>… {articles.length} articles.
            </p>
          </div>
        </section>

        <section className="container" style={{ paddingTop: "0", paddingBottom: "0" }}>
          <AdBlock />
        </section>


        <section className="section" style={{ paddingTop: "0" }}>
          <div className="container">
            <h2 style={{ fontSize: "1.35rem", fontWeight: 700, marginBottom: "24px", textAlign: "center" }}>
              Tous les bons plans jardin & animaux ({articles.length})
            </h2>
            {articles.length === 0 ? (
              <p style={{ textAlign: "center", color: "var(--muted-foreground)", padding: "64px 0" }}>
                Les bons plans jardin seront bientôt disponibles.
              </p>
            ) : (
              <BrandFilter
                articles={cards}
                offerDetailsAtTop
                brands={JARDIN_BRANDS}
                productTypes={JARDIN_PRODUCT_TYPES}
                sortBrandsBy="alpha"
              />
            )}
          </div>
        </section>
      </main>

      <div data-nosnippet>
      <footer className="footer">
        <div className="container">
          <div className="footer-bottom">
            <p>© {new Date().getFullYear()} BonsPlansMania — Certains liens sont des liens affiliés.</p>
          </div>
        </div>
      </footer>
      </div>
    </>
  );
}
