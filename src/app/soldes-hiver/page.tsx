import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/app/components/Header";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "Soldes d’hiver 2027 : dates officielles et vrais bons plans",
  description: "Soldes d’hiver 2027 du 6 janvier au 9 février : dates par département, calendrier outre-mer, soldes Amazon et conseils pour comparer les prix.",
  alternates: { canonical: "https://bonsplansmania.fr/soldes-hiver" },
  openGraph: { title: "Soldes d’hiver 2027 : dates et guide pratique", description: "Le calendrier national, les exceptions et les bons réflexes avant d’acheter.", url: "https://bonsplansmania.fr/soldes-hiver", type: "website", locale: "fr_FR" },
};

const calendar = [
  ["Calendrier national, Bas-Rhin, Haut-Rhin et Corse", "6 janvier 2027 à 8 h", "9 février 2027"],
  ["Meurthe-et-Moselle, Meuse, Moselle et Vosges", "Samedi 2 janvier 2027", "5 février 2027"],
  ["Guadeloupe", "2 janvier 2027", "5 février 2027"],
  ["Martinique, Guyane et Mayotte", "6 janvier 2027", "9 février 2027"],
  ["Saint-Pierre-et-Miquelon", "20 janvier 2027", "23 février 2027"],
  ["Saint-Barthélemy et Saint-Martin", "1er mai 2027", "4 juin 2027"],
  ["La Réunion : soldes d’hiver austral", "4 septembre 2027", "1er octobre 2027"],
];
const guides = [
  ["Bons plans Amazon", "/bons-plans-amazon", "Consultez les offres du moment ; une promotion de décembre n’est pas une offre des soldes de janvier."],
  ["Codes promo Amazon", "/code-promo/amazon", "Vérifiez les produits éligibles, les vendeurs, le minimum d’achat et les conditions du code."],
  ["Maison et petit électroménager", "/bons-plans-maison", "Comparez le modèle exact, les accessoires et le coût de livraison."],
  ["Mode et vêtements", "/bons-plans-mode", "Regardez les tailles disponibles et les modalités de retour avant de commander."],
  ["Beauté et parfums", "/bons-plans-beaute", "Comparez les contenances et le prix au litre ou aux 100 ml."],
  ["High-tech", "/bons-plans-tech", "Contrôlez la génération, le stockage, l’état et l’identité du vendeur."],
];

export default function WinterSalesPage() {
  const breadcrumb = { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
    { "@type": "ListItem", position: 1, name: "Accueil", item: "https://bonsplansmania.fr" },
    { "@type": "ListItem", position: 2, name: "Soldes d’hiver", item: "https://bonsplansmania.fr/soldes-hiver" },
  ] };
  return <>
    <Header activePage="/soldes-hiver" />
    <main className={styles.main}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }} />
      <nav aria-label="Fil d’Ariane"><Link href="/">Accueil</Link> / Soldes d’hiver</nav>
      <header className={styles.hero}>
        <p className={styles.eyebrow}>Le rendez-vous shopping de janvier</p>
        <h1>Soldes d’hiver 2027 : dates officielles et vrais bons plans</h1>
        <p>En ligne et dans la majorité des magasins, les soldes d’hiver 2027 commencent le <strong>mercredi 6 janvier à 8 heures</strong> et se terminent le <strong>mardi 9 février inclus</strong> selon le calendrier national. Voici les dates à retenir et les points à comparer pour acheter utile.</p>
        <p className={styles.date}>Calendrier vérifié le <time dateTime="2027-01-02">2 janvier 2027</time> · Par <Link href="/qui-suis-je">Nathalie</Link></p>
      </header>
      <aside className={styles.summary} aria-label="Les soldes en bref">
        <strong>En bref</strong>
        <ul><li>Cinq semaines au calendrier national, avec des exceptions locales en magasin.</li><li>Sur internet, le calendrier national s’applique quel que soit le siège du marchand.</li><li>En magasin, les soldes ont lieu du <strong>2 janvier au 5 février inclus</strong> en Guadeloupe, en Meurthe-et-Moselle, dans la Meuse, en Moselle et dans les Vosges.</li></ul>
      </aside>
      <nav className={styles.toc} aria-label="Sommaire"><a href="#calendrier">Dates par département</a><a href="#amazon">Amazon et enseignes</a><a href="#comparer">Comparer les prix</a><a href="#droits">Retours et garanties</a></nav>
      <section id="calendrier"><h2>Quelle est la date des soldes d’hiver 2027 dans votre département ?</h2>
        <p>Le deuxième mercredi de janvier tombe le 13 en 2027. La règle nationale avance donc l’ouverture au premier mercredi, le 6 janvier. Les exceptions suivantes concernent les magasins des territoires indiqués.</p>
        <div className={styles.tableWrap}><table><caption>Calendrier des soldes d’hiver 2027 — fin de période incluse</caption><thead><tr><th scope="col">Territoire</th><th scope="col">Début</th><th scope="col">Fin</th></tr></thead><tbody>{calendar.map(([area, start, end]) => <tr key={area}><th scope="row">{area}</th><td>{start}</td><td>{end}</td></tr>)}</tbody></table></div>
        <p><strong>Alsace-Moselle : attention à la distinction.</strong> Le Bas-Rhin et le Haut-Rhin suivent le 6 janvier. En Moselle, les soldes en magasin commencent le samedi 2 janvier 2027, comme en Meurthe-et-Moselle, dans la Meuse et dans les Vosges. À La Réunion, les soldes de janvier en ligne ne doivent pas être confondus avec les soldes d’hiver austral de septembre.</p>
      </section>
      <section id="amazon"><h2>Soldes Amazon et grandes enseignes : où chercher les bons plans ?</h2>
        <p>Avant l’ouverture, utilisez ces rubriques pour établir votre liste et noter les prix. Pendant les soldes, contrôlez toujours la variante et le panier final chez le marchand. Nous ne présentons pas une fiche ancienne comme une promotion encore disponible.</p>
        <div className={styles.grid}>{guides.map(([title, href, description]) => <article key={href}><h3><Link href={href}>{title}</Link></h3><p>{description}</p></article>)}</div>
        <p>Sur Amazon, distinguez l’offre vendue par Amazon de celle d’un vendeur tiers, le neuf de la seconde main, et le coupon réservé à certains comptes. Une adhésion Prime éventuelle et la livraison peuvent changer le coût total. Sur les autres enseignes, vérifiez aussi les exclusions et les avantages réservés aux clients inscrits.</p>
        <p>Certains liens commerciaux de nos rubriques passent par <code>/go/</code> : Bons Plans Mania peut percevoir une commission sur les achats effectués via ces liens.</p>
      </section>
      <section id="comparer"><h2>Comment reconnaître une réduction intéressante ?</h2>
        <ol><li><strong>Fixez un budget et un besoin.</strong> Notez le produit, sa référence et les fonctions utiles avant de regarder les pourcentages.</li><li><strong>Comparez la même version.</strong> Couleur, capacité, lot, accessoires et état doivent correspondre.</li><li><strong>Gardez une trace du prix.</strong> Une capture datée avant les soldes permet de comparer avec le prix réellement observé.</li><li><strong>Vérifiez la référence annoncée.</strong> Un prix conseillé n’est pas forcément le prix habituel payé. Pour une annonce de réduction, contrôlez le prix antérieur utilisé par le vendeur.</li><li><strong>Calculez le total.</strong> Ajoutez livraison, abonnement éventuel et frais de retour ; déduisez uniquement un coupon effectivement appliqué au panier.</li></ol>
        <p>Pour un achat prévu, attendre une démarque peut être utile. Pour un produit dont vous n’avez pas besoin, même une réduction élevée reste une dépense. Retrouvez aussi notre guide pour <Link href="/tenir-son-budget">tenir son budget</Link>.</p>
      </section>
      <section id="droits"><h2>Retours, échange et garanties pendant les soldes</h2>
        <p>Un produit soldé conserve les garanties légales. Pour un achat en magasin, un échange pour simple changement d’avis dépend de la politique commerciale de l’enseigne. En ligne, le délai de rétractation est généralement de 14 jours, sous réserve des exceptions légales, par exemple certains produits personnalisés. Consultez les modalités et les frais de retour avant de commander.</p>
      </section>
      <section><h2>Questions fréquentes sur les soldes de janvier 2027</h2>
        <details><summary>Quand commencent les soldes d’hiver sur internet ?</summary><p>Le mercredi 6 janvier 2027 à 8 heures selon le calendrier national, y compris si le marchand est installé dans un département à calendrier dérogatoire.</p></details>
        <details><summary>Les ventes privées sont-elles des soldes ?</summary><p>Ce sont des opérations distinctes. Consultez notre <Link href="/article/hub-meilleures-ventes-privees-beaute-mode-juin-2026">sélection de ventes privées et promotions</Link>. Une vente privée avant le 6 janvier n’est pas une ouverture anticipée de la période nationale des soldes.</p></details>
        <details><summary>Quand se terminent les soldes d’hiver 2027 ?</summary><p>Le calendrier national, qui vaut aussi pour les achats en ligne, se termine le mardi 9 février inclus. En magasin, les soldes se terminent le 5 février en Lorraine et en Guadeloupe, le 23 février à Saint-Pierre-et-Miquelon et le 4 juin à Saint-Barthélemy et à Saint-Martin.</p></details>
        <details><summary>Faut-il attendre la deuxième démarque ?</summary><p>Il n’y a pas de meilleure date valable pour tous les produits : le prix peut baisser, mais une taille ou un modèle peut aussi disparaître. Comparez au prix relevé avant l’opération.</p></details>
      </section>
      <section className={styles.sources}><h2>Sources du calendrier et des règles</h2><ul><li><a href="https://www.economie.gouv.fr/particuliers/mes-droits-conso/bien-consommer/les-dates-des-soldes-dhiver-en-2027">Bercy, calendrier national et exceptions locales pour 2027</a></li><li><a href="https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000055318328">Arrêté du 22 décembre 2026 prolongeant les soldes d’hiver 2027</a></li><li><a href="https://www.lyon-metropole.cci.fr/actualite/dates-des-soldes-2027">CCI Lyon Métropole : dates 2027 et commerce en ligne</a></li><li><a href="https://www.france.fr/fr/evenement/soldes-hiver/">France.fr, Agence nationale du tourisme : calendrier des territoires</a></li><li><a href="https://www.service-public.gouv.fr/particuliers/vosdroits/F24037">Service Public : réglementation, retours et garanties</a></li><li><a href="https://www.economie.gouv.fr/dgccrf/les-fiches-pratiques/soldes-droit-des-consommateurs-et-obligations-des-commercants">DGCCRF : droits et obligations pendant les soldes</a></li></ul><p>Cette page conserve son adresse d’une saison à l’autre. Pour l’édition précédente des soldes d’été, consultez <Link href="/article/soldes-ete-2026-dates-astuces-vrais-bons-plans">notre guide des soldes d’été 2026</Link>.</p></section>
    </main>
  </>;
}
