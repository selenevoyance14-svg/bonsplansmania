import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/app/components/Header";
import { BEAUTY_BOXES_2026 } from "@/lib/beauty-boxes-2026";
import { getBeautyBoxCatalog } from "@/lib/beauty-box-catalog";
import { getAllArticles } from "@/lib/articles";
import BeautyBoxFilters from "./BeautyBoxFilters";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "Meilleures box beauté 2026 : prix, avis et comparatif",
  description: "Comparez les box beauté 2026 par marque et formule : prix datés, contenu, engagement, valeur annoncée et offres vérifiées.",
  alternates: { canonical: "https://bonsplansmania.fr/meilleures-box-beaute" },
  openGraph: { title: "Box beauté 2026 : le comparatif mis à jour", description: "Prix, contenu, engagement et offres des principales box beauté.", url: "https://bonsplansmania.fr/meilleures-box-beaute", type: "website" },
};

export default function BeautyBoxesHub() {
  const beautyBoxCatalog = getBeautyBoxCatalog();
  const productTests = getAllArticles()
    .filter(({ meta }) => meta.category === "test-gratuit" && !meta.expired)
    .sort((a, b) => (b.meta.updated || b.meta.date).localeCompare(a.meta.updated || a.meta.date))
    .slice(0, 8);
  const itemList = { "@context": "https://schema.org", "@type": "ItemList", name: "Meilleures box beauté 2026", numberOfItems: beautyBoxCatalog.length, itemListElement: beautyBoxCatalog.map((box, index) => ({ "@type": "ListItem", position: index + 1, name: `${box.brand} ${box.name}`, url: `https://bonsplansmania.fr${box.articleHref}` })) };
  return <><Header activePage="/meilleures-box-beaute" /><main className={styles.main}>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemList) }} />
    <section className={styles.hero}><div className="container"><p className={styles.eyebrow}>Comparateur et agrégateur beauté</p><h1>Box beauté 2026 : prix, avis et comparatif</h1><p className={styles.intro}>Découvrez les box de décembre, avec Biotyfull en tête de notre sélection. Comparez-les par budget, univers et type de formule, puis retrouvez les dernières campagnes de tests et d’échantillons gratuits publiées sur Bons Plans Mania.</p><div className={styles.stats}><span><strong>{beautyBoxCatalog.length}</strong> offres de box référencées</span><span><strong>{productTests.length}</strong> tests récents à découvrir</span><span><strong>Prix datés</strong> et conditions affichées</span></div></div></section>
    <section className={`container ${styles.section}`}><div className={styles.monthlyFeature}><p className={styles.sectionKicker}>La sélection du mois</p><h2>Les huit box de décembre 2026</h2><p>Biotyfull Box ouvre notre sélection de décembre. Comparez les huit box, leurs contenus, les premiers paiements et les engagements avant de choisir.</p><Link href="/article/box-beaute-decembre-2026-comparatif">Comparer les box de décembre →</Link></div></section>
    <section className={`container ${styles.section}`}><h2>Comparatif rapide des box beauté</h2><p className={styles.explainer}>Sélection de décembre vérifiée le 3 décembre 2026. Comparez le premier paiement, les mensualités suivantes et les frais de livraison. Les valeurs produits annoncées ne sont pas des anciens prix de vente des coffrets. Liens affiliés : Bons Plans Mania peut percevoir une commission sur vos achats, sans surcoût pour vous.</p><div className={styles.tableWrap}><table><thead><tr><th>Box</th><th>Prix constaté</th><th>Contenu</th><th>Formule</th><th>Offre</th></tr></thead><tbody>{BEAUTY_BOXES_2026.map((box) => <tr key={box.brand}><td><Link href={box.articleHref}><strong>{box.brand}</strong><br />{box.name}</Link></td><td><strong>{box.price}</strong>{box.value ? <small>{box.value}</small> : null}<small>Tarif vérifié le {box.checkedAt}</small></td><td>{box.contents}</td><td>{box.commitment}</td><td><a className={styles.tableOffer} href={box.merchantHref} target="_blank" rel="nofollow sponsored noopener" aria-label={`Voir l’offre ${box.brand} sur le site marchand (nouvel onglet)`}>Voir l’offre</a></td></tr>)}</tbody></table></div></section>
    <section className={`container ${styles.section}`}><h2>Les box beauté disponibles</h2><BeautyBoxFilters catalog={beautyBoxCatalog} /></section>
    <section className={`container ${styles.section}`} id="tests-produits"><div className={styles.sectionIntro}><div><p className={styles.sectionKicker}>Échantillons et campagnes</p><h2>Tests de produits et échantillons gratuits</h2></div><Link href="/tests-produits-gratuits-2026">Voir tous les tests produits</Link></div><p className={styles.explainer}>Ces campagnes sont gratuites, mais une inscription ne garantit pas la sélection. Les dates et critères de participation sont précisés dans chaque fiche.</p><div className={styles.testGrid}>{productTests.map(({ meta }) => <article className={styles.testCard} key={meta.slug}><Link href={`/article/${meta.slug}`} className={styles.testImage}><img src={meta.image} alt={meta.imageAlt} loading="lazy" /></Link><div><p className={styles.testMeta}>Test produit · vérifié le {new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" }).format(new Date(`${meta.updated || meta.date}T12:00:00`))}</p><h3><Link href={`/article/${meta.slug}`}>{meta.title}</Link></h3><p>{meta.description}</p><Link className={styles.testLink} href={`/article/${meta.slug}`}>Voir les conditions</Link></div></article>)}</div></section>
    <section className={`container ${styles.guide}`}><h2>Quelle box beauté choisir en 2026 ?</h2><p>Pour une découverte mensuelle, comparez le prix récurrent, les formats et surtout les conditions de résiliation. Une offre de bienvenue très généreuse peut déclencher un abonnement : vérifiez toujours le récapitulatif avant le paiement.</p><h2>Box mensuelle ou édition limitée ?</h2><p>Une box mensuelle convient pour recevoir régulièrement des nouveautés. Une édition limitée est un achat ponctuel, souvent plus simple si vous cherchez un cadeau ou si vous ne voulez aucun renouvellement automatique.</p><p><Link href="/categorie/box-beaute">Voir aussi tous nos articles consacrés aux box beauté</Link></p></section>
  </main></>;
}
