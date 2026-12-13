"use client";

import { useEffect, useState } from "react";

const start = Date.parse("2026-12-12T09:00:00+01:00");
const end = Date.parse("2026-12-14T00:00:00+01:00");

export default function DartyWeekend() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const now = Date.now();
    if (now >= end) return;
    const show = window.setTimeout(() => setVisible(Date.now() < end), Math.max(0, start - now));
    const hide = window.setTimeout(() => setVisible(false), end - now);
    return () => {
      clearTimeout(show);
      clearTimeout(hide);
    };
  }, []);

  if (!visible) return null;
  return (
    <aside className="container" style={{ marginBlock: 20 }}>
      <div style={{ background: "#f1faf8", border: "1px solid #a9d8cd", borderRadius: 16, padding: "clamp(16px, 4vw, 28px)", lineHeight: 1.6 }}>
        <strong>En ligne jusqu’au dimanche 13 décembre 2026 à 23 h 59</strong>
        <h2>15 € en carte cadeau Darty par tranche de 150 €</h2>
        <p>Choisissez le code selon le rayon. Vous payez la totalité de votre commande et recevez une carte pour un prochain achat.</p>
        <ul style={{ paddingLeft: 20, marginBlock: 12 }}>
          <li><strong>DARTY150 dès 150 €</strong> en petit électroménager, son, objets connectés, mobilité urbaine, imprimantes, tablettes Android, photo et gaming. Pour 300 € éligibles, vous recevez <strong>30 €</strong>.</li>
          <li><strong>DARTY600 dès 600 €</strong> en gros électroménager, TV et vidéo, informatique hors tablettes Android et téléphonie. Pour 600 € éligibles, vous recevez <strong>60 €</strong>.</li>
        </ul>
        <p><strong>Carte utilisable uniquement en magasin Darty en France métropolitaine du 21 décembre 2026 au 21 janvier 2027</strong>, en une ou plusieurs fois.</p>
        <p>Une utilisation par client, sans cumul avec un autre code avantage. Le seuil exclut l’éco-participation et la redevance pour copie privée. Marketplace, seconde vie, lots, abonnements, services payants et literie exclus. Certains modèles sont aussi exclus. Vérifiez le montant de la carte au panier avant de payer.</p>
      </div>
    </aside>
  );
}
