import styles from "./AliExpressChristmasPreview.module.css";
import Link from "next/link";
import { CODE_PROMO_OFFERS, getOfferAffiliateUrl } from "@/lib/code-promo-offers";

/** Annonce préalable ; les codes actifs restent dans le catalogue habituel. */
export default function AliExpressChristmasPreview({ now = new Date() }: { now?: Date }) {
  const offers = CODE_PROMO_OFFERS.filter((offer) =>
    offer.brandSlug === "aliexpress" && offer.code?.startsWith("12CSFR") &&
    offer.starts && new Date(offer.starts) > now,
  );
  if (!offers.length) return null;

  return (
    <section className="section" aria-labelledby="aliexpress-noel-title">
      <div className="container">
        <div className={styles.card}>
        <p className={styles.badge}>À venir · AliExpress</p>
        <h2 id="aliexpress-noel-title">Promo de Noël : jusqu’à 55 € de remise dès le 7 décembre</h2>
        <p>Préouverture les 5 et 6 décembre 2026, jusqu’à 23 h 59. Les sept codes ci-dessous sont annoncés pour la vente du <strong>7 au 13 décembre 2026 à 23 h 59, heure de Paris</strong>, sur les articles sélectionnés.</p>
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <caption>Codes à venir — pas encore utilisables</caption>
            <thead><tr><th scope="col">Remise</th><th scope="col">Minimum d’achat</th><th scope="col">Code</th></tr></thead>
            <tbody>{offers.map((offer) => <tr key={offer.id}>
              <td>{offer.value}</td>
              <td>{offer.valueLabel?.replace("DÈS ", "Dès ")}</td>
              <td><code>{offer.code}</code></td>
            </tr>)}</tbody>
          </table>
        </div>
        <p>Codes communiqués par le programme partenaire, sans test au panier. Vérifiez les produits éligibles, le cumul éventuel et les frais de livraison avant paiement.</p>
        <p className={styles.actions}><Link href="/code-promo/aliexpress">Tous les codes AliExpress</Link><a href={getOfferAffiliateUrl(offers[0])} target="_blank" rel="nofollow sponsored noopener">Voir la sélection sur AliExpress</a></p>
        <p><small>Lien affilié : Bons Plans Mania peut percevoir une commission sur les achats effectués via ce lien.</small></p>
        </div>
      </div>
    </section>
  );
}
