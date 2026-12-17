import {cardFields} from "@/lib/card-fields";
import { isTechArticle } from "@/lib/tech-article";
import { getAllArticles, isEffectivelyExpired } from "@/lib/articles";
import Header from "@/app/components/Header";
import BrandFilter from "@/app/components/BrandFilter";
import { TECH_BRANDS } from "@/lib/brand-filters";
import type { Metadata } from "next";
import { ChevronRight, Smartphone } from "lucide-react";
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
  title: "Bons plans high-tech : smartphones, PC et mobilité",
  description: "Découvrez les offres high-tech et mobilité : smartphones, PC, écouteurs, montres connectées, vélos et trottinettes électriques. Prix et conditions indiqués.",
  alternates: { canonical: "https://bonsplansmania.fr/bons-plans-tech" },
  openGraph: {
    title: "Bons plans high-tech : smartphones, PC et mobilité",
    description: "Découvrez les offres high-tech et mobilité : smartphones, PC, écouteurs, montres connectées, vélos et trottinettes électriques. Prix et conditions indiqués.",
    url: "https://bonsplansmania.fr/bons-plans-tech",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Bons plans high-tech : smartphones, PC et mobilité",
    description: "Découvrez les offres high-tech et mobilité : smartphones, PC, écouteurs, montres connectées, vélos et trottinettes électriques. Prix et conditions indiqués.",
  },
};

export default async function BonsPlansTechPage() {
  const all = getAllArticles();
  const articles = all.filter((a) => !isEffectivelyExpired(a.meta) && isTechArticle(a.meta));

  const cards = articles.map((a) => {
    const cl = categoryLabels[a.meta.category];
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
      price: a.meta.price,
      ...cardFields(a),
      // A secondary comparison link does not change a declared single deal.
      ...(a.meta.deal?.kind === "single" ? {
        multipleOffers: false,
        productHeading: a.meta.productHeading ?? {
          title: a.meta.title, intro: a.meta.description, detail: "", merchant: "Amazon",
        },
      } : {}),
      techProduct: !!(a.meta.deal || (a.meta.productHeading && a.meta.merchantTip && a.meta.price)),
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
          name: "Bons plans high-tech : smartphones, PC et mobilité",
          description: "Tous les bons plans tech : smartphones, ordinateurs, écouteurs, montres connectées, trottinettes et vélos électriques.",
          url: "https://bonsplansmania.fr/bons-plans-tech",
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
            { "@type": "ListItem", position: 2, name: "Coin Tech" },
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
              <span><Smartphone size={12} style={{ display: "inline", verticalAlign: "middle", marginRight: "4px" }} />Coin Tech</span>
            </nav>
            <h1 style={{ fontSize: "2rem", fontWeight: 800, marginBottom: "8px" }}>
              <Smartphone size={22} style={{ display: "inline", verticalAlign: "middle", marginRight: "8px", color: "#2563eb" }} />
              Bons plans high-tech : smartphones, PC et mobilité
            </h1>
            <p style={{ color: "var(--muted-foreground)", maxWidth: "720px" }}>
              Tous les <strong>bons plans tech & mobilité électrique</strong> du moment : smartphones, ordinateurs portables, tablettes, écouteurs Bluetooth, montres connectées, trottinettes et vélos électriques. <strong>Apple, Samsung, Google, Xiaomi, Sony, JBL, Isinwheel</strong>… {articles.length} articles.
            </p>
          </div>
        </section>

        <section className="container" style={{ paddingTop: "0", paddingBottom: "0" }}>
          <AdBlock />
        </section>


        <section className="section bpm-category-offers" style={{ paddingTop: "0" }}>
          <div className="container">
            <h2 style={{ fontSize: "1.35rem", fontWeight: 700, marginBottom: "24px", textAlign: "center" }}>
              Tous les bons plans tech ({articles.length})
            </h2>
            {articles.length === 0 ? (
              <p style={{ textAlign: "center", color: "var(--muted-foreground)", padding: "64px 0" }}>
                Les bons plans tech seront bientôt disponibles.
              </p>
            ) : (
              <BrandFilter articles={cards} brands={TECH_BRANDS} sortBrandsBy="alpha" />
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
