import type { CodePromoOffer } from "./code-promo-offers";

const brandSlug = "dr-pierre-ricaud";
const affiliateUrl = "https://www.awin1.com/cread.php?awinmid=6977&awinaffid=990397&ued=https%3A%2F%2Fwww.ricaud.com%2Ffr-fr%2F";
const common = { category: "Beauté", verification: "merchant" as const };

// Calendrier partenaire. Un seuil indéterminé exclut le code du catalogue public.
const codes = [
  ["NOEL10", "2026-12-25", "2026-12-29", 10, 5000],
  ["SOLDES15", "2027-01-06", "2027-01-07", 15, 5000],
  ["NUIT10", "2027-01-14", "2027-01-17", null, null], // 10 € dès 50 ou 60 €, à confirmer.
  ["BEAUTE27", "2027-01-21", "2027-01-24", 10, 5000],
  ["HIVER15", "2027-01-29", "2027-02-02", 15, 5000],
] as const;

const winterDays = {
  id: "dpr-winter-days-2027", brandSlug, affiliateUrl,
  type: "soldes" as const, starts: "2027-01-06", expires: "2027-02-02",
  value: "Soldes", title: "Winter Days chez Dr Pierre Ricaud : quatre soins à découvrir",
  conditions: "Du 6 janvier au 2 février 2027 inclus. Découvrez la crème de nuit Régénération Suprême Collector, la crème lifting cou et décolleté, la crème rééquilibrante et la crème anti-rides comblante. Vérifiez le prix et la disponibilité de chaque soin sur la boutique.",
  details: { ...common, summary: "Quatre crèmes pour le visage, le cou et le décolleté. Tarifs selon la référence." },
};

export const ricaudWinterOffers: CodePromoOffer[] = [
  winterDays,
  ...codes.flatMap(([code, starts, expires, percent, minimum]) => {
    if (minimum === null) return [];
    const amount = percent === null ? "10 €" : percent + " %";
    const threshold = minimum / 100;
    const summary = "Sur les articles éligibles. Exclusions et cumul à vérifier au panier.";
    return [{
      id: "dpr-" + code.toLowerCase() + "-" + starts, brandSlug, affiliateUrl,
      type: "code" as const, code, starts, expires,
      title: amount + " supplémentaires dès " + threshold + " € d’achat",
      value: "-" + amount, valueLabel: "DÈS " + threshold + " €",
      conditions: "Saisissez " + code + " au panier dès " + threshold + " € d’achats éligibles. Vérifiez la remise avant de payer et les conditions de cumul avec les offres en cours.",
      details: { ...common, minimum, summary, ...(percent === null ? { euros: 1000 } : { percent }) },
    }];
  }),
];
