import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/app/components/Header";
import AdBlock from "@/app/components/AdBlock";
import { getActiveProductTests } from "@/lib/active-product-tests";
import ProductTestFilters from "./ProductTestFilters";
import styles from "../guide-solaires-2026/page.module.css";

export const metadata: Metadata = {
  title: "Tests produits gratuits : programmes et candidatures",
  description: "Comparez les programmes de tests produits gratuits : inscription, sélection, conditions et campagnes dont la clôture est renseignée.",
  alternates: { canonical: "https://bonsplansmania.fr/tests-produits-gratuits-2026" },
  openGraph: { title: "Tests produits gratuits : programmes et candidatures", description: "Les conditions pour candidater, sans promesse de sélection.", url: "https://bonsplansmania.fr/tests-produits-gratuits-2026", type: "website" },
};

const programs = [
  ["Mon Avis Le Rend Gratuit Carrefour", "test-produit-gratuit-carrefour-mon-avis-le-rend-gratuit", "Produits offerts sous condition d’achat en magasin participant."],
  ["Testez Pour Nous", "test-gratuit-testezpournous-testeur-produits-2026", "Études et tests selon le profil et les invitations."],
  ["Sampleo", "sampleo-cashback-courses-friskies-pampers-rozana-avril-2026", "Campagnes sur candidature, puis missions pour les profils retenus."],
  ["Kiabi Community", "kiabi-community-test-produit-vetements-gratuit", "Tests de vêtements selon les conditions du Club des testeuses."],
  ["La Boîte Rose", "la-boite-rose-coffrets-gratuits-grossesse-bebe", "Coffrets et échantillons grossesse et bébé, selon disponibilité."],
];

export default function ProductTestsHub() {
  const entries = getActiveProductTests();
  const schema = { "@context": "https://schema.org", "@type": "ItemList", name: "Tests produits gratuits", numberOfItems: entries.length,
    itemListElement: entries.map((item, index) => ({ "@type": "ListItem", position: index + 1, name: `${item.platform} : ${item.name}`, url: `https://bonsplansmania.fr${item.articleHref}` })),
  };
  return <>
    <Header activePage="/tests-produits-gratuits-2026" />
    <main className={styles.main}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
      <section className={styles.hero}><div className="container">
        <p className={styles.eyebrow}>Inscription, sélection et conditions</p>
        <h1>Tests produits gratuits : programmes et candidatures</h1>
        <p className={styles.intro}>Comparez les plateformes avant de candidater. Une inscription gratuite ne garantit pas de recevoir un produit ; certaines offres imposent un achat ou des missions après sélection.</p>
        <p className={styles.updated}>Guide enrichi le <time dateTime="2026-12-08">8 décembre 2026</time>. Les campagnes à clôture dépassée sont retirées de cette sélection lors de la génération du site.</p>
      </div></section>
      <section className={`container ${styles.guide}`}><h2>Quel programme de produits gratuits choisir ?</h2>
        <ul>{programs.map(([name, slug, description]) => <li key={slug}><Link href={`/article/${slug}`}>{name}</Link> : {description}</li>)}</ul>
        <p>Les programmes sont permanents, mais leurs campagnes et leurs stocks changent. Consultez la fiche et le site organisateur avant de vous inscrire.</p>
      </section>
      <section className={`container ${styles.section}`}><h2>Programmes et campagnes à consulter</h2>
        <p>{entries.length} fiches : programmes permanents et campagnes dont la date de clôture est renseignée et non dépassée. Les inscriptions peuvent être fermées plus tôt par l’organisateur.</p>
        <ProductTestFilters entries={entries} />
      </section>
      <section className={`container ${styles.guide}`}><h2>Comment participer à un test produit ?</h2>
        <p>Complétez honnêtement votre profil, vérifiez l’éligibilité puis candidatez à une campagne adaptée. Conservez l’invitation et respectez les missions demandées si vous êtes retenu. Ne confondez pas produit offert, achat remboursé et cadeau sous condition d’achat.</p>
        <p>Pour les petits formats et coffrets, consultez notre <Link href="/echantillons-gratuits">guide des échantillons gratuits et de leurs conditions</Link>.</p>
        <h2>Pourquoi ne suis-je pas sélectionné ?</h2><p>Le nombre de places est limité et chaque campagne vise un profil. Une absence de sélection ne signifie pas que votre compte ne fonctionne pas. Vérifiez vos coordonnées, les messages reçus et la date de candidature.</p>
        <p><Link href="/article/top-sites-tester-produits-gratuits-2026">Comparer les plateformes de tests produits gratuits</Link></p>
      </section>
      <AdBlock format="in-article" collapseWhenEmpty />
    </main>
  </>;
}
