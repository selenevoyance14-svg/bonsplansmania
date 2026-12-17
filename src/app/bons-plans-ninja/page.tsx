import {cardFields} from "@/lib/card-fields";
import { getAllArticles } from "@/lib/articles";
import Header from "@/app/components/Header";
import BrandFilter from "@/app/components/BrandFilter";
import { NINJA_BRANDS } from "@/lib/brand-filters";
import type { Metadata } from "next";
import { ChevronRight, Flame } from "lucide-react";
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
  title: "Bons plans Ninja : air fryers, CREAMi et SLUSHi",
  description: "Retrouvez les offres Ninja : air fryers Foodi, CREAMi, SLUSHi, CRISPi et blenders. Comparez les modèles, capacités, prix et conditions avant de choisir.",
  alternates: { canonical: "https://bonsplansmania.fr/bons-plans-ninja" },
  openGraph: {
    title: "Bons plans Ninja : air fryers, CREAMi et SLUSHi",
    description: "Retrouvez les offres Ninja : air fryers Foodi, CREAMi, SLUSHi, CRISPi et blenders. Comparez les modèles, capacités, prix et conditions avant de choisir.",
    url: "https://bonsplansmania.fr/bons-plans-ninja",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Bons plans Ninja : air fryers, CREAMi et SLUSHi",
    description: "Retrouvez les offres Ninja : air fryers Foodi, CREAMi, SLUSHi, CRISPi et blenders. Comparez les modèles, capacités, prix et conditions avant de choisir.",
  },
};

// La marque Ninja doit être un mot entier : « Ninjago » est une gamme LEGO.
const EXCLUDED_TAGS_FROM_HERE = new Set(["puericulture", "allaitement", "tire-lait", "biberon", "poussette", "siege-auto", "babyphone", "tetine", "chaise-haute", "porte-bebe", "cosy-bebe", "lit-bebe", "table-a-langer", "couche-bebe", "lait-maternel"]);

const EXCLUDED_CATEGORIES = new Set(["test-gratuit", "test-avis", "concours", "box-beaute"]);

function isNinjaArticle(meta: { slug?: string; tags?: string[]; category?: string }) {
  if (meta.category && EXCLUDED_CATEGORIES.has(meta.category)) return false;
  const slug = (meta.slug || "").toLowerCase();
  // Les Tortues Ninja sont une licence de jouets, pas la marque électroménager.
  if (/(^|-)tortues?-ninja(-|$)/.test(slug)) return false;
  if (/(^|-)ninja(-|$)/.test(slug)) return true;
  const tags = (meta.tags || []).map((t) => t.toLowerCase());
  if (tags.some((t) => EXCLUDED_TAGS_FROM_HERE.has(t))) return false;
  return tags.some((t) => t === "ninja" || t.startsWith("ninja-"));
}

export default async function BonsPlansNinjaPage() {
  const all = getAllArticles();
  const articles = all.filter((a) => isNinjaArticle(a.meta));

  const cards = articles.map((a) => {
    const cl = categoryLabels[a.meta.category];
    const fields = cardFields(a);
    const single = a.meta.deal?.kind === "single";
    const individual = !!fields.productHeading && !a.meta.guide &&
      (single || (!a.meta.deal && !fields.multipleOffers));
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
      ...fields,
      multipleOffers: single && individual ? false : fields.multipleOffers,
      techProduct: individual,
      affiliateUrl: a.meta.guide ? undefined : a.meta.affiliateUrl,
    };
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "Bons plans Ninja : air fryers, CREAMi et SLUSHi",
          description: "Tous les bons plans, promos et tests sur les produits Ninja : airfryers Foodi, sorbetières CREAMi, machines à granités SLUSHi, friteuses CRISPi.",
          url: "https://bonsplansmania.fr/bons-plans-ninja",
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
            { "@type": "ListItem", position: 2, name: "Bons Plans Ninja" },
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
              <span><Flame size={12} style={{ display: "inline", verticalAlign: "middle", marginRight: "4px" }} />Bons Plans Ninja</span>
            </nav>
            <h1 style={{ fontSize: "2rem", fontWeight: 800, marginBottom: "8px" }}>
              <Flame size={22} style={{ display: "inline", verticalAlign: "middle", marginRight: "8px", color: "#dc2626" }} />
              Bons plans Ninja : air fryers, CREAMi et SLUSHi
            </h1>
            <p style={{ color: "var(--muted-foreground)", maxWidth: "720px" }}>
              Retrouvez les <strong>bons plans Ninja actuellement publiés</strong> sur les <strong>Airfryers Foodi</strong> (Dual Zone, FlexDrawer), les machines à desserts glacés <strong>CREAMi</strong>, les machines à boissons glacées <strong>SLUSHi</strong>, les appareils <strong>CRISPi</strong> et les blenders. {articles.length} articles.
            </p>
          </div>
        </section>

        <section className="container" style={{ paddingTop: "0", paddingBottom: "0" }}>
          <AdBlock />
        </section>


        <section className="section bpm-category-offers" style={{ paddingTop: "0" }}>
          <div className="container">
            <h2 style={{ fontSize: "1.35rem", fontWeight: 700, marginBottom: "24px", textAlign: "center" }}>
              Tous les bons plans Ninja ({articles.length})
            </h2>
            {articles.length === 0 ? (
              <p style={{ textAlign: "center", color: "var(--muted-foreground)", padding: "64px 0" }}>
                Les bons plans Ninja seront bientôt disponibles.
              </p>
            ) : (
              <BrandFilter articles={cards} brands={NINJA_BRANDS} />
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
