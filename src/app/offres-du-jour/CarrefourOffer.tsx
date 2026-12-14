"use client";
import { useEffect, useState } from "react";
import PartnerCode from "../components/PartnerCode";
import styles from "../components/prozis.module.css";
import { FEATURED_PARTNER as campaign, isFeaturedPartnerActive } from "@/lib/featured-partner";

export default function CarrefourOffer() {
  const [visible, setVisible] = useState(false);
  const [dashVisible, setDashVisible] = useState(false);
  useEffect(() => {
    const refresh = () => {
      const now = new Date();
      setVisible(isFeaturedPartnerActive(campaign, now));
      setDashVisible(now.getTime() >= Date.parse("2026-12-14T00:00:00+01:00") &&
        now.getTime() < Date.parse("2026-12-21T00:00:00+01:00"));
    };
    const frame = requestAnimationFrame(refresh);
    const interval = setInterval(refresh, 30000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      cancelAnimationFrame(frame);
      clearInterval(interval);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  const code = campaign.promoCode;
  const showCode = visible && campaign.merchant === "carrefour" && code;
  if (!showCode && !dashVisible) return null;
  return <>
    {dashVisible && <div className={styles.wrap}>
      <section className={styles.hero} aria-label="Offre fidélité Dash">
        <div>
          <b className={styles.kicker}>CARREFOUR DRIVE · DU 14 AU 20 DÉCEMBRE 2026</b>
          <h2>70 capsules Dash à 30 € avec 24 € crédités sur la carte Club</h2>
          <p>Pour la lessive Dash 2 en 1 Ambre &amp; Orchidée, vous payez <strong>30 € au Drive</strong>.
            Carrefour crédite 80 % du prix sur votre carte. Si vous utilisez ensuite les 24 € de cagnotte, les 70 lavages vous reviennent à <strong>6 €</strong>.</p>
          <small>Carte Club ou PASS, dès 25 € de commande. Six produits maximum par offre et par foyer.
            Sélectionnez votre Drive pour vérifier le prix, le stock et la cagnotte.</small>
          <small>Lien affilié : Bons Plans Mania peut percevoir une commission sur les achats effectués via ce lien.</small>
        </div>
        <div className={styles.actions}>
          <a href="/go/carrefour-dash-70-decembre-2026" target="_blank" rel="nofollow sponsored noopener"
            data-affiliate-merchant="carrefour" data-affiliate-position="carrefour_catalogue">
            Voir les 70 capsules Dash chez Carrefour →
          </a>
        </div>
      </section>
    </div>}
    {showCode && <div className={styles.wrap}>
    <section className={styles.hero} aria-label="Code promo Carrefour">
      <div>
        <b className={styles.kicker}>CARREFOUR · PARTENAIRE</b>
        <h2>{campaign.amount} {campaign.title}</h2>
        <p>{campaign.conditions}</p>
        <p>Jusqu’au {new Date(campaign.endsAt).toLocaleDateString("fr-FR", {dateStyle:"long",timeZone:"Europe/Paris"})} inclus · <a href="/code-promo/carrefour">Voir les conditions</a></p>
        <small>Lien affilié · Bons Plans Mania peut percevoir une commission sur vos achats.</small>
      </div>
      <div className={styles.actions}>
        <PartnerCode merchant="carrefour" code={code} id={campaign.id} place="carrefour_catalogue" />
        <a href={campaign.primaryCtaHref} target="_blank" rel="nofollow sponsored noopener"
          data-affiliate-merchant="carrefour" data-campaign-id={campaign.id} data-affiliate-position="carrefour_catalogue">
          Voir l’offre chez Carrefour →
        </a>
      </div>
    </section>
  </div>}
  </>;
}
