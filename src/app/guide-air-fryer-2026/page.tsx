import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/app/components/Header";

import { getAirFryerCatalog } from "@/lib/air-fryer-catalog";
import AirFryerFilters, { GuidePrice } from "./AirFryerFilters";
import styles from "./page.module.css";

const title = "Guide Air Fryer 2027 : quel modèle choisir selon vos repas ?";
const description =
  "Comparez les capacités, les formats et les prix des friteuses sans huile. Un tiroir, deux zones ou une grande cuve pour vos repas en famille ?";
const url = "https://bonsplansmania.fr/guide-air-fryer-2026";
export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: url },
  openGraph: { title, description, url, type: "website" },
};

export default function AirFryerGuidePage() {
  const catalog = getAirFryerCatalog();
  const selection = catalog.filter((item) => item.featured);
  const schema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Guide Air Fryer 2027",
    numberOfItems: selection.length,
    itemListElement: selection.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: `${item.brand} ${item.name}`,
      url: `https://bonsplansmania.fr${item.articleHref}`,
    })),
  };
  return (
    <>
      <Header activePage="/guide-air-fryer-2026" />
      <main className={styles.main}>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
        <section className={styles.hero}>
          <div className="container">
            <p className={styles.eyebrow}>Guide d’achat · prix datés</p>
            <h1>Quel Air Fryer choisir en 2027 ?</h1>
            <p className={styles.intro}>
              Pour cuire un poulet entier, regardez la largeur du panier. Pour
              servir des légumes et du poisson en même temps, privilégiez deux
              zones réglables séparément. Comparez les formats et les prix
              relevés hors livraison.
            </p>
            <p className={styles.updated}>
              {selection.length} modèles comparés dans la sélection principale ·
              d’autres fiches accessibles avec les filtres
            </p>
            <p>
              <Link href="/article/bons-plans-airfryers-carrefour-octobre-2026">
                Découvrir la sélection Air Fryer Carrefour
              </Link>
            </p>
          </div>
        </section>
        <section className={`container ${styles.section}`}>
          <h2>Comparatif rapide des Air Fryer</h2>
          <div className={styles.tableWrap}>
            <table>
              <thead>
                <tr>
                  <th>Modèle</th>
                  <th>Capacité</th>
                  <th>Pour qui ?</th>
                  <th>Prix constaté</th>
                </tr>
              </thead>
              <tbody>
                {selection.map((item) => (
                  <tr key={`${item.brand}-${item.name}`}>
                    <td>
                      <Link href={item.articleHref}>
                        <strong>{item.brand}</strong>
                        <br />
                        {item.name}
                      </Link>
                    </td>
                    <td>
                      {item.capacity}
                      <small>{item.types.join(" · ")}</small>
                    </td>
                    <td>{item.household}</td>
                    <td>
                      <GuidePrice item={item} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <section className={`container ${styles.section}`}>
          <h2>Trouver un Air Fryer par marque ou format</h2>
          <AirFryerFilters catalog={catalog} />
        </section>
        <section className={`container ${styles.guide}`}>
          <h2>Mono-cuve ou double zone ?</h2>
          <p>
            Un modèle mono-cuve prend généralement moins de place. Une double
            zone permet de cuire deux préparations avec des réglages différents.
            La capacité utile et l’encombrement comptent davantage que le nombre
            de programmes.
          </p>
          <p>
            <Link href="/article/meilleur-airfryer-friteuse-sans-huile-2026">
              Lire notre comparatif détaillé des meilleures friteuses sans huile
            </Link>
          </p>
          <h2>Le conseil de Nathalie</h2>
          <p>
            Avant de choisir, mesurez la place disponible devant la machine pour
            sortir le tiroir. Si vous cuisinez souvent des gratins, comparez
            aussi les dimensions de votre plat à celles du panier. Deux petits
            tiroirs de 4 litres ne peuvent pas accueillir le même plat qu’une
            cuve de 8 litres.
          </p>
        </section>
      </main>
    </>
  );
}
