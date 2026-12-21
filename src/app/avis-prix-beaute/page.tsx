import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Sparkles } from "lucide-react";
import Header from "@/app/components/Header";
import AdBlock from "@/app/components/AdBlock";
import { COMMUNITY_PRODUCTS } from "@/lib/community-products";
import MyFavoriteProducts from "@/app/components/MyFavoriteProducts";
import CommunityProductList from "@/app/components/CommunityProductList";
import styles from "./avis-prix-beaute.module.css";

const canonical = "https://bonsplansmania.fr/avis-prix-beaute";

export const metadata: Metadata = {
  title: "Comparateur beauté – Prix des parfums, soins et maquillages",
  description:
    "Comparez les produits beauté par marque et par rayon, consultez les avis, les tests de Nathalie et les offres vérifiées chez plusieurs marchands.",
  alternates: { canonical },
};

export default function AvisPrixBeautePage() {
  return (
    <>
      <Header activePage="/avis-prix-beaute" />
      <main>
        <section className={styles.hero}>
          <div className="container">
            <nav className="breadcrumbs">
              <Link href="/">Accueil</Link>
              <ChevronRight size={12} />
              <span>Avis et prix beauté</span>
            </nav>

            <div className={styles.heroInner}>
              <span className={styles.eyebrow}>
                <Sparkles size={16} /> {COMMUNITY_PRODUCTS.length} fiches
                produits
              </span>
              <h1 className={styles.title}>
                Comparateur beauté : trouvez vos parfums, soins et maquillages{" "}
                <em>au meilleur prix</em>
              </h1>

            </div>
          </div>
        </section>
        <MyFavoriteProducts />
        <div className="container">
          <CommunityProductList />
        </div>

        <section
          className="container"
          style={{ paddingTop: "0", paddingBottom: "0" }}
        >
          <AdBlock />
        </section>

        <section className="section" style={{ paddingTop: "8px" }}>
          <div className="container">
            <h2
              style={{
                fontSize: "1.35rem",
                fontWeight: 750,
                marginBottom: "14px",
              }}
            >
              Guides, tests et offres beauté
            </h2>
            <div className={styles.editorialGrid}>
              <Link
                href="/categorie/comparatif"
                className={styles.editorialLink}
              >
                <strong>Guides et comparatifs beauté</strong>
                <span>
                  Des sélections pour comparer les usages, les formats et les
                  critères importants.
                </span>
              </Link>
              <Link
                href="/categorie/test-avis"
                className={styles.editorialLink}
              >
                <strong>Tests et avis produits</strong>
                <span>
                  Les produits réellement essayés, avec leurs points forts et
                  leurs limites.
                </span>
              </Link>
              <Link href="/bons-plans-beaute" className={styles.editorialLink}>
                <strong>Bons plans beauté</strong>
                <span>
                  Les offres ponctuelles vérifiées chez Amazon et les autres
                  marchands.
                </span>
              </Link>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
