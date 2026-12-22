import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { cents, money, saving } from "@/lib/deal-model";
import { priceState } from "@/lib/price-review";
import Header from "@/app/components/Header";
import { getAllArticles, isEffectivelyExpired } from "@/lib/articles";
import { getAdventCalendarCatalog } from "@/lib/advent-calendar-catalog";
import { review, type Calendar } from "./review";
import BrandCalendarFilter from "./BrandCalendarFilter";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "Calendriers de l'Avent 2026 : prix, contenu et comparatif",
  description: "Comparez les calendriers de l'Avent 2026 : prix datés, contenu, frais de port et conditions d’abonnement.",
  alternates: { canonical: "https://bonsplansmania.fr/calendriers-de-l-avent-2026" },
  openGraph: {
    title: "Calendriers de l'Avent 2026 : le comparatif mis à jour",
    description: "Calendriers de l’Avent 2026 par marque, prix et univers.",
    url: "https://bonsplansmania.fr/calendriers-de-l-avent-2026",
    type: "website",
  },
};

export default function AdventCalendarsHub() {
  const articles = new Map(getAllArticles().map(({ meta }) => [meta.slug, meta]));
  const after = articles.get("calendrier-apres-jozz-time-to-shine-beauty-success-2026");
  const savings = saving(cents(after?.price), cents(after?.prix_origine));
  const catalog = getAdventCalendarCatalog().flatMap((item): Calendar[] => {
    const slug = item.articleHref.slice("/article/".length);
    const meta = articles.get(slug);
    const update = review[slug];
    if (!meta?.affiliateUrl || meta.archiveOnly || isEffectivelyExpired(meta) || update === null) return [];
    return [{
      ...item,
      merchantHref: `/go/${meta.affiliateAlias || slug}`,
      asin: meta.amazonAsin,
      name: item.name.split(/ à [0-9]+[,.][0-9]+\s*€/)[0],
      contents: "", price: "Prix à vérifier", value: undefined,
      checkedAt: "", status: "Disponibilité à vérifier",
      ...update,
    }];
  });
  const comparisonCalendars = catalog.filter(item => item.price.includes("€"));
  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Calendriers de l'Avent 2026",
    numberOfItems: catalog.length,
    itemListElement: catalog.map((calendar, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: `${calendar.brand} ${calendar.name}`,
      url: `https://bonsplansmania.fr${calendar.articleHref}`,
    })),
  };

  return (
    <>
      <Header activePage="/calendriers-de-l-avent-2026" />
      <main className={styles.main}>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemList) }} />
        <section className={styles.hero}>
          <div className="container">
            <p className={styles.eyebrow}>Beauté · Jeux · Gourmandises</p>
            <h1>Calendriers de l’Avent 2026 : prix, contenu et comparatif</h1>
            <p className={styles.intro}>Comparez les surprises et les formats avant de choisir. Les prix sont hors livraison. Pour les coffrets avec abonnement, vérifiez aussi le montant des prochaines box.</p>
            <div className={styles.stats}><span><strong>{catalog.length}</strong> fiches référencées</span><span><strong>{new Set(catalog.map((item) => item.brand)).size}</strong> marques comparées</span><span><strong>Prix datés</strong> et disponibilités indiquées</span></div>
            <p className={styles.updated}>Revue du 19 décembre 2026 · Prix Amazon actualisés automatiquement</p>
            <Link href="/calendriers-de-l-avent-lego-2026" className={styles.legoSpotlight}>
              <span>🧱</span>
              <span><strong>Page spéciale LEGO 2026</strong>Comparez City, Friends, Disney, Marvel, Star Wars et Harry Potter.</span>
              <span aria-hidden>→</span>
            </Link>
          </div>
        </section>

        {after?.priceReview && after.affiliateUrl && !after.archiveOnly && !isEffectivelyExpired(after)
          && priceState(after.priceReview, after.merchant || "", Date.now()).current && (
          <section className={`container ${styles.section}`} id="calendrier-apres">
            <div className={styles.after}>
              <Image src={after.image} alt={after.imageAlt} width={280} height={280} />
              <div>
                <strong>{after.merchant} · {after.title}</strong>
                <h2>7 surprises beauté pour patienter jusqu’au Nouvel An</h2>
                <p>Un coffret sans abonnement à ouvrir du 25 au 31 décembre.</p>
                <p><b>{after.price}</b>{savings && <> · {after.referenceLabel} <del>{after.prix_origine}</del>
                  <br />Économisez {money(savings.difference)} (−{savings.percent} %)</>}</p>
                <a href={`/go/${after.affiliateAlias || after.slug}`} target="_blank" rel="nofollow sponsored noopener">Profiter de l’offre</a>
                <Link href={`/article/${after.slug}`}>Découvrir les 7 surprises</Link>
              </div>
            </div>
          </section>
        )}

        <section className={`container ${styles.section}`}>
          <h2>Calendriers beauté · Prix relevés chez les marchands</h2>
          <p className={styles.sectionIntro}>Les valeurs produits annoncées ne sont pas des anciens prix de vente des calendriers. Les prix et les conditions sont ceux des fiches marchandes, sans test au panier. Liens affiliés : Bons Plans Mania peut percevoir une commission sur vos achats, sans surcoût pour vous.</p>
          <div className={styles.tableWrap}>
            <table>
              <thead><tr><th>Calendrier</th><th>Prix constaté</th><th>Contenu</th><th>Disponibilité</th></tr></thead>
              <tbody>{comparisonCalendars.map((calendar) => (
                <tr key={`${calendar.brand}-${calendar.name}`}>
                  <td>
                    <a
                      href={calendar.merchantHref}
                      target="_blank"
                      rel="nofollow sponsored noopener"
                    >
                      <strong>{calendar.brand}</strong><br />{calendar.name}
                    </a>
                  </td>
                  <td><strong>{calendar.price}</strong>{calendar.value ? <small>{calendar.value}</small> : null}<small>Contrôle : {calendar.checkedAt}</small></td>
                  <td>{calendar.contents}</td><td>{calendar.status}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </section>

        <section className={`container ${styles.section}`}>
          <h2>Tous les calendriers de la sélection</h2>
          <p className={styles.sectionIntro}>Recherchez un calendrier puis filtrez par marque, univers, destinataire ou disponibilité. Les offres Fnac et Amazon d’un même modèle LEGO sont présentées séparément. Les prix inconnus restent en fin de tri.</p>
          <BrandCalendarFilter catalog={catalog} />
        </section>

        <section className={`container ${styles.guide}`}>
          <h2>Comment choisir son calendrier de l’Avent 2026 ?</h2>
          <p>Comparez le prix payé, la valeur annoncée par la marque, le nombre de grands formats et surtout le type de produits. Un calendrier moins cher mais adapté à vos habitudes peut être plus intéressant qu’un coffret premium rempli de produits que vous n’utiliserez pas.</p>
          <h2>Quand acheter son calendrier de l’Avent ?</h2>
          <p>En décembre, vérifiez la date de livraison pour votre adresse ou la disponibilité en retrait avant de commander. Pour ouvrir les cases après Noël, regardez aussi les calendriers de l’Après.</p>
        </section>
      </main>
    </>
  );
}
