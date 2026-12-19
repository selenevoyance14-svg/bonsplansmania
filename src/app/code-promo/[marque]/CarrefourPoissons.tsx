"use client";
import { useEffect, useState } from "react";

export function periode(t: number) {
  if (t < Date.parse("2026-12-19T00:00:00+01:00") || t >= Date.parse("2026-12-25T00:00:00+01:00")) return null;
  return t < Date.parse("2026-12-21T00:00:00+01:00") ? "market" : "hyper";
}

export default function CarrefourPoissons() {
  const [phase, setPhase] = useState<ReturnType<typeof periode>>(null);
  useEffect(() => {
    const refresh = () => setPhase(periode(Date.now()));
    refresh();
    const timer = window.setInterval(refresh, 15000);
    window.addEventListener("pageshow", refresh);
    return () => { clearInterval(timer); window.removeEventListener("pageshow", refresh); };
  }, []);
  if (!phase) return null;
  return <section className="container" aria-label="Bons d’achat sur le poisson fumé">
    <div style={{background:"#fff8ee",color:"#69223b",padding:"clamp(16px,4vw,30px)",marginBlock:24,borderRadius:18,lineHeight:1.6}}>
      <h2>Saumon et truite fumés · Des bons à utiliser plus tard</h2>
      <p>Présentez votre carte Club ou PASS. Le seuil se calcule après remises sur les produits éligibles, en une seule fois. Vous payez la totalité aujourd’hui.</p>
      {phase === "market" && <p><strong>Market · dimanche 20 décembre uniquement, hors Drive.</strong> Dès 10 € payés, recevez 50 % en deux bons égaux. À 20 €, vous atteignez le plafond de deux bons de 5 €. Utilisez-les dans le Market émetteur, le premier du 21 au 27 décembre, le second du 28 décembre au 3 janvier. <a href="https://www.carrefour.fr/offres-du-moment/bons-achat/courses-alimentaires">Vérifier les Market participants</a></p>}
      <p><strong>Hypermarchés et Drive participants · du 20 au 24 décembre 2026.</strong> Pour 30 € payés, vous obtenez 10 € pour vos prochaines courses. En hypermarché, ce premier bon est utilisable du 26 décembre au 3 janvier sur un achat éligible d’au moins 10 €.</p>
      <p>En Drive, retirez votre commande avant l’envoi du code par e-mail le 28 décembre. Il sera utilisable en Drive jusqu’au 11 janvier 2027 inclus. <a href="https://static.carrefour.fr/static/cfr/C4FR/2026/12-decembre/modalites/Modalites_Saumon_HM_S51.pdf">Consulter le règlement hypermarchés et Drive (PDF)</a></p>
    </div>
  </section>;
}
