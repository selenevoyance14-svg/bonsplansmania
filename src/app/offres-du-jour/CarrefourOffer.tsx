"use client";
import { useEffect, useState } from "react";
import PartnerCode from "../components/PartnerCode";
import styles from "../components/prozis.module.css";
import { FEATURED_PARTNER as campaign, isFeaturedPartnerActive } from "@/lib/featured-partner";

export default function CarrefourOffer() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const refresh = () => setVisible(isFeaturedPartnerActive(campaign, new Date()));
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
  if (!visible || campaign.merchant !== "carrefour" || !code) return null;
  return <div className={styles.wrap}>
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
  </div>;
}
