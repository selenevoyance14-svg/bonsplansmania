export type SolarGuideProduct = {
  brand: string;
  name: string;
  spf: string;
  asin?: string;
  price?: string;
  checkedAt?: string;
  referencePrice?: string;
  savings?: string;
  conditions?: string;
  usages: string[];
  skinTypes: string[];
  format: string;
  image: string;
  imageAlt: string;
  articleHref: string;
  merchantHref: string;
};

export const SOLAR_GUIDE_2026: SolarGuideProduct[] = [
  {
    brand: "Beauty of Joseon",
    name: "Relief Sun Riz + Niacinamide (2026)",
    spf: "SPF 50+ PA++++",
    price: "14,40 €",
    checkedAt: "19 décembre 2026",
    conditions: "YesStyle France · En stock au relevé. Livraison standard offerte dès 45 € selon la fiche. Aucun test au panier.",
    referencePrice: "18,00 € barrés sur YesStyle",
    savings: "Économie de 3,60 € (20 %)",
    usages: ["Visage", "K-Beauty"],
    skinTypes: ["Peau normale à sèche", "Peau sensible"],
    format: "Crème visage 50 ml",
    image: "/images/articles/beauty-of-joseon-relief-sun-creme-solaire-yesstyle-2026.png",
    imageAlt: "Crème solaire Beauty of Joseon Relief Sun SPF 50+",
    articleHref: "/article/beauty-of-joseon-relief-sun-creme-solaire-yesstyle-2026",
    merchantHref: "/go/beauty-of-joseon-relief-sun-creme-solaire-yesstyle-2026",
  },
  {
    brand: "CeraVe",
    name: "Lait solaire invisible hydratant",
    spf: "SPF 50+",
    asin: "B0G1N8TBST",
    usages: ["Visage et corps"],
    skinTypes: ["Peau sensible", "Peau normale à sèche"],
    format: "Lait visage et corps",
    image: "/images/articles/bon-plan-amazon-cerave-lait-solaire-invisible-spf50-2026.webp",
    imageAlt: "Lait solaire invisible hydratant CeraVe SPF 50+",
    articleHref: "/article/bon-plan-amazon-cerave-lait-solaire-invisible-spf50-2026",
    merchantHref: "/go/bon-plan-amazon-cerave-lait-solaire-invisible-spf50-2026",
  },
  {
    brand: "Clinique",
    name: "Émulsion Hydratante Tellement Différente",
    spf: "SPF 50",
    asin: "B0F9H7LP8D",
    usages: ["Visage"],
    skinTypes: ["Peau normale à sèche"],
    format: "75 ml",
    image: "/images/articles/amazon-clinique-emulsion-hydratante-spf50-2026.png",
    imageAlt: "Émulsion hydratante Clinique SPF 50 de 75 ml",
    articleHref: "/article/bon-plan-amazon-clinique-emulsion-hydratante-spf50-2026",
    merchantHref: "/go/bon-plan-amazon-clinique-emulsion-hydratante-spf50-2026",
  },
  {
    brand: "Corine de Farme",
    name: "Crème solaire au monoï",
    spf: "SPF 50",
    asin: "B0CZXWPXZC",
    usages: ["Visage et corps"],
    skinTypes: ["Toute la famille"],
    format: "50 ml",
    image: "/images/articles/bp-corine-de-farme-creme-solaire-visage-corps-spf50-monoi.png",
    imageAlt: "Crème solaire Corine de Farme visage et corps SPF 50 au monoï",
    articleHref: "/article/bon-plan-amazon-corine-de-farme-creme-solaire-visage-corps-spf50-monoi-2026",
    merchantHref: "/go/bon-plan-amazon-corine-de-farme-creme-solaire-visage-corps-spf50-monoi-2026",
  },
  {
    brand: "ISDIN",
    name: "FotoUltra Active Unify",
    spf: "SPF 50+",
    asin: "B00KYOVRLS",
    usages: ["Visage"],
    skinTypes: ["Taches pigmentaires", "Peau normale à sèche"],
    format: "50 ml",
    image: "/images/articles/bon-plan-amazon-isdin-fotoultra-active-unify-spf50-2026.webp",
    imageAlt: "Protection solaire visage ISDIN FotoUltra Active Unify SPF 50+",
    articleHref: "/article/bon-plan-amazon-isdin-fotoultra-active-unify-spf50-2026",
    merchantHref: "/go/bon-plan-amazon-isdin-fotoultra-active-unify-spf50-2026",
  },
  {
    brand: "ISDIN",
    name: "Fusion Fluid matifiant",
    spf: "SPF 50+",
    asin: "B00J5G2Q1Q",
    usages: ["Visage"],
    skinTypes: ["Peau mixte à grasse"],
    format: "50 ml",
    image: "/images/articles/bon-plan-amazon-isdin-fusion-fluid-spf50-2026.webp",
    imageAlt: "Protection solaire visage ISDIN Fusion Fluid SPF 50+",
    articleHref: "/article/bon-plan-amazon-isdin-fusion-fluid-spf50-2026",
    merchantHref: "/go/bon-plan-amazon-isdin-fusion-fluid-spf50-2026",
  },
  {
    brand: "Nivea",
    name: "Sun Protect & Hydrate Kids spray coloré",
    spf: "SPF 50+",
    asin: "B07BR6WLK1",
    usages: ["Bébé et enfant", "Visage et corps"],
    skinTypes: ["Peau sensible", "Toute la famille"],
    format: "Spray 200 ml",
    image: "/images/articles/bon-plan-amazon-nivea-sun-kids-spf50-spray-704-euros-aout-2026.png",
    imageAlt: "Spray solaire Nivea Sun Kids SPF 50+ pour enfant",
    articleHref: "/article/bon-plan-amazon-nivea-sun-kids-spf50-spray-704-euros-aout-2026",
    merchantHref: "/go/bon-plan-amazon-nivea-sun-kids-spf50-spray-704-euros-aout-2026",
  },
];
