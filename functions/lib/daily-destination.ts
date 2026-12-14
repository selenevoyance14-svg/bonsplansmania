import {merchantDestination} from "./merchant-destination";

// Public French product pages only. Never resolve a tracked short link by clicking it.
// A price here excludes codes, gifts and any discount that requires a basket.
const pages:Record<string,string>={
  "bon-plan-prozis-abg10-ail-noir-vieilli-30-gelules-8-99-euros-septembre-2026": "abg10-ail-noir-vieilli-250-mg-30-gelules-vegetariennes",
  "bon-plan-prozis-air-fryer-krisp-noir-novembre-2026": "friteuse-numerique-air-fryer-krisp-noir",
  "bon-plan-prozis-amino-pump-classique-30-doses-septembre-2026": "amino-pump-30-serv",
  "bon-plan-prozis-avoine-instantanee-1kg-3-84-euros-septembre-2026": "avoine-instantanee-1000-g",
  "bon-plan-prozis-big-shot-pre-workout-12x60ml-novembre-2026": "12-x-big-shot-pre-workout-60-ml",
  "bon-plan-prozis-big-shot-pre-workout-46-doses-aout-2026": "big-shot-pre-workout-46-servings",
  "bon-plan-prozis-collagene-magnesium-180-comprimes-8-44-euros-2026": "collagen-magnesium-180-tabs",
  "bon-plan-prozis-collagene-whey-900g-37-09-euros-2026": "collagene-whey-900-g",
  "bon-plan-prozis-creatine-micronpure-300g-23-39-euros-2026": "creatine-micronpure-300-g",
  "bon-plan-prozis-creatine-micronpure-600g-44-36-euros-2026": "creatine-micronpure-600g",
  "bon-plan-prozis-extreme-big-shot-pre-workout-20-doses-aout-2026": "extreme-big-shot-pre-workout-20-servings",
  "bon-plan-prozis-huile-ail-propolis-60-capsules-9-59-euros-septembre-2026": "huile-dail-propolis-500-mg-60-capsules-molles",
  "bon-plan-prozis-magnesium-bisglycinate-albion-60-gelules-novembre-2026": "bisglycinate-de-magnesium-albion-60-gelules-vegetaliennes",
  "bon-plan-prozis-nappage-caramel-beurre-sale-250g-novembre-2026": "nappage-indulgent-caramel-au-beurre-sale-250-g",
  "bon-plan-prozis-nutzer-bar-noisette-chocolat-lait-x10-11-24-euros-2026": "nutzer-bar-noisette-et-chocolat-au-lait-x-10",
  "bon-plan-prozis-peptan-collagene-marin-200g-10-49-euros-2026": "peptan-hydrolyzed-marine-collagen-peptides-200g",
  "bon-plan-prozis-peptiplus-collagene-hydrolyse-900g-33-59-euros-2026": "peptiplus-proteines-de-collagene-hydrolysees-900-g",
  "bon-plan-prozis-protein-gourmet-bar-lot-12-20-99-euros-septembre-2026": "protein-gourmet-bar-x-12",
  "bon-plan-prozis-real-whey-hydro-collagen-907g-35-99-euros-2026": "real-whey-hydro-collagen-907g",
  "bon-plan-prozis-real-whey-protein-907g-44-99-euros-septembre-2026": "100-real-whey-protein-907g",
  "bon-plan-prozis-shaker-fusion-rose-aout-2026": "shaker-bottle-fusion-rose",
  "bon-plan-prozis-supreme-vegan-protein-3-sachets-2-79-euros-septembre-2026": "sachet-supreme-100-vegan-protein-25-g-x-3",
  "bon-plan-prozis-supreme-whey-protein-907g-39-09-euros-septembre-2026": "supreme-whey-protein-907g",
  "bon-plan-prozis-tcm-c8-keto-poudre-250g-novembre-2026": "tcm-c8-keto-en-poudre-250-g",
  "bon-plan-prozis-whey-choco-butter-duo-cacao-noisette-200g-novembre-2026": "whey-choco-butter-duo-200-g-cacao-noisette",
  "bon-plan-prozis-zero-creatine-150g-15-59-euros-2026": "zero-creatine-150-g",
  "bon-plan-prozis-zero-creatine-300g-novembre-2026": "zero-creatine-300-g",
  "prozis-big-shot-sans-cafeine-46-doses": "big-shot-pre-workout-sans-cafeine-46-doses",
  "prozis-creatine-creapure-300g-1750-euros-2026": "creatine-creapure-300-g",
  "prozis-creatine-creapure-professional-150g-28-59-euros-novembre-2026": "creatine-creapure-professional-150-g",
  "prozis-creatine-monohydratee-90-comprimes-960-euros-2026": "creatine-monohydratee-90-comprimes",
  "prozis-gouttes-autobronzantes-clair-30ml-2026": "gouttes-autobronzantes-visage-et-corps-clair-30-ml",
  "prozis-prime-mass-gainer-2722g-51-99-euros-2026": "prime-mass-gainer-2722-g",
  "prozis-sweat-demi-zippe-athleisure-p-bleu-marine-30-euros-2026": "sweat-demi-zippe-pour-homme-athleisure-p-bleu-marine",
  "prozis-vitamine-d3-professional-120-capsules-9-euros-2026": "vitamin-d3-professional-120-capsules-molles",
  "prozis-whey-prime-creatine-907g-2026": "100-whey-prime-creatine-907g",
  "prozis-whey-prime-isolate-creatine-907g-2026": "100-whey-prime-isolate-creatine-907g"
};

export function dailyDestination(slug:string,value:string){
  if(/^https:\/\/prozis\.com\/[a-zA-Z0-9]+\/?$/.test(value)&&Object.hasOwn(pages,slug)){
    return merchantDestination("https://www.prozis.com/fr/fr/prozis/"+pages[slug]);
  }
  return merchantDestination(value);
}
