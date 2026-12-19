import { hasDirectMerchantCta } from "@/lib/article-commerce";
import {cardFields} from "@/lib/card-fields";
import { isBeauteArticle } from "@/lib/beaute-article";
import { getAllArticles, isEffectivelyExpired } from "@/lib/articles";
import Header from "@/app/components/Header";
import BrandFilter from "@/app/components/BrandFilter";
import { BEAUTE_BRANDS } from "@/lib/brand-filters";
import type { Metadata } from "next";
import { ChevronRight, Sparkles } from "lucide-react";
import AdBlock from "@/app/components/AdBlock";

const BEAUTE_PRODUCT_TYPES = [
  {
    key: "appareils-beaute",
    label: "Appareils beauté",
    keywords: ["appareil-beaute", "seche-cheveux", "sèche-cheveux", "lisseur", "boucleur", "brosse-chauffante", "tondeuse", "rasoir-electrique", "epilateur", "manucure"],
  },
  {
    key: "cheveux",
    label: "Cheveux",
    keywords: ["cheveux", "soin-cheveux", "shampoing", "apres-shampoing", "masque-cheveux", "keratine", "coloration"],
  },
  {
    key: "maquillage",
    label: "Maquillage",
    keywords: ["maquillage", "makeup", "mascara", "fond-de-teint", "fards-paupieres", "rouge-a-levres", "rouge à lèvres", "lipstick", "vernis-ongles"],
  },
  {
    key: "parfum",
    label: "Parfum",
    keywords: ["parfum", "eau-de-parfum", "eau-de-toilette", "brume-parfumee", "perfume-mist"],
  },
  {
    key: "rouge-a-levres",
    label: "Rouge à lèvres",
    keywords: ["rouge-a-levres", "rouge à lèvres", "rouge a levres", "lipstick"],
  },
  {
    key: "soin-corps",
    label: "Soins du corps",
    keywords: ["soin-corps", "lait-corps", "creme-corps", "gommage-corps", "huile-corps", "deodorant"],
  },
  {
    key: "soin-solaire",
    label: "Soins solaires",
    keywords: ["soin-solaire", "creme-solaire", "protection-solaire", "spf", "aftersun", "after-sun", "auto-bronzant"],
  },
  {
    key: "soin-visage",
    label: "Soins du visage",
    keywords: ["soin-visage", "creme-visage", "serum-visage", "masque-visage", "nettoyant-visage", "toner", "essence-visage", "anti-age", "anti-rides"],
  },
];

const categoryLabels: Record<string, { label: string; color: string }> = {
  "bon-plan":         { label: "Bon Plan",              color: "bon-plan" },
  "bon-plan-beaute":  { label: "Bon Plan",              color: "bon-plan" },
  "test-gratuit":     { label: "Test Gratuit",          color: "test-gratuit" },
  "test-avis":        { label: "Test & Avis",           color: "test-avis" },
  "concours":         { label: "Concours",              color: "concours" },
  "box-beaute":       { label: "Box Beauté",            color: "box-beaute" },
  "beaute":           { label: "Beauté",                color: "beaute" },
  "selection":        { label: "Beauté",                color: "beaute" },
  "calendrier-avent": { label: "Calendrier de l'Avent", color: "calendrier-avent" },
  "code-promo":       { label: "Code Promo",            color: "code-promo" },
};

export const metadata: Metadata = {
  title: "Bons plans beauté : soins, maquillage et parfums",
  description: "Découvrez nos offres beauté : soins du visage et du corps, maquillage, parfums et cheveux. Retrouvez les prix, conditions et sélections par marque.",
  alternates: { canonical: "https://bonsplansmania.fr/bons-plans-beaute" },
  openGraph: {
    title: "Bons plans beauté : soins, maquillage et parfums",
    description: "Découvrez nos offres beauté : soins du visage et du corps, maquillage, parfums et cheveux. Retrouvez les prix, conditions et sélections par marque.",
    url: "https://bonsplansmania.fr/bons-plans-beaute",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Bons plans beauté : soins, maquillage et parfums",
    description: "Découvrez nos offres beauté : soins du visage et du corps, maquillage, parfums et cheveux. Retrouvez les prix, conditions et sélections par marque.",
  },
};

// Filtre ultra-strict : tag exact OU slug contient token dédié beauté.
// Jamais de match sur title/description (trop permissif).
export default async function BonsPlansBeautePage() {
  const all = getAllArticles();
  const articles = all.filter(
    (a) => !isEffectivelyExpired(a.meta) && isBeauteArticle(a.meta)
  );

  const cards = articles.map((a) => {
    const cl = categoryLabels[a.meta.category];
    const fields = cardFields(a);
    const hasRange = fields.multipleOffers && /dès\s+[\d\s,.]+€/i.test(a.meta.title);
    const direct = !a.meta.guide && !fields.multipleOffers && hasDirectMerchantCta(a.meta);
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
      ...fields,
      price: hasRange || a.meta.guide ? undefined : a.meta.price?.replace(/^à partir de\s+/i, "dès "),
      priceInTitle: !a.meta.guide,
      articleCta: a.meta.guide
        ? (a.meta.guide.presentation === "selection" ? "Voir la sélection" : "Voir le comparatif")
        : fields.multipleOffers ? "Voir les offres" : undefined,
      direct: direct ? "/go/" + (a.meta.affiliateAlias || a.meta.slug) : undefined,
    };
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "Bons plans beauté : soins, maquillage et parfums",
          description: "Les bons plans beauté publiés sur Bons Plans Mania : soins, maquillage, parfums et cheveux.",
          url: "https://bonsplansmania.fr/bons-plans-beaute",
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
            { "@type": "ListItem", position: 2, name: "Coin Beauté" },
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
              <span><Sparkles size={12} style={{ display: "inline", verticalAlign: "middle", marginRight: "4px" }} />Coin Beauté</span>
            </nav>
            <h1 style={{ fontSize: "2rem", fontWeight: 800, marginBottom: "8px" }}>
              <Sparkles size={22} style={{ display: "inline", verticalAlign: "middle", marginRight: "8px", color: "#ec4899" }} />
              Bons plans beauté : soins, maquillage et parfums
            </h1>
            <p style={{ color: "var(--muted-foreground)", maxWidth: "720px" }}>
              Retrouvez les <strong>bons plans beauté publiés sur Bons Plans Mania</strong> :
              soins du visage, maquillage, parfums, cheveux et appareils beauté.
              Les offres terminées sont retirées de cette sélection. {articles.length} articles sont actuellement référencés.
            </p>
          </div>
        </section>

        <section className="container" style={{ paddingTop: "0", paddingBottom: "0" }}>
          <AdBlock />
        </section>


        <section className="section" style={{ paddingTop: "0" }}>
          <div className="container">
            <h2 style={{ fontSize: "1.35rem", fontWeight: 700, marginBottom: "24px", textAlign: "center" }}>
              Tous les bons plans beauté ({articles.length})
            </h2>
            {articles.length === 0 ? (
              <p style={{ textAlign: "center", color: "var(--muted-foreground)", padding: "64px 0" }}>
                Les bons plans beauté seront bientôt disponibles.
              </p>
            ) : (
              <BrandFilter
                articles={cards}
                offerDetailsAtTop
                brands={BEAUTE_BRANDS}
                productTypes={BEAUTE_PRODUCT_TYPES}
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
