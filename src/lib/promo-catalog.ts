import {
  CODE_PROMO_OFFERS,
  getOfferAffiliateUrl,
  getOfferBrand,
  getOfferDestinationUrl,
  type CodePromoOffer,
} from "./code-promo-offers";
import { CODES_PERMANENTS_OFFERS } from "./codes-permanents-data";
import { clean, type Rule, type Deal } from "./promo-rules";
const rules: Record<string, Rule> = {
  "carrefour-jowcrf30-trois-commandes-decembre-2026": {
    priority: 1,
    shortTitle: "Vos courses Carrefour avec Jow",
    verification: "merchant",
    checked: "2026-12-30",
    category: "Courses",
    first: true,
    minimum: 6000,
    euros: 1000,
    summary:
      "Sur chacune des trois premières commandes payées via Jow, hors remises immédiates.",
  },
  "prozis-bonsmania-10": {
    priority: 2,
    shortTitle: "Le code partenaire Bons Plans Mania",
    category: "Sport",
    summary:
      "Code partenaire. Vérifiez les produits éligibles et le cumul au panier.",
  },
  "xmas15-decembre-2026": {
    priority: 3,
    shortTitle: "La sélection de Noël pour bébé",
    verification: "merchant",
    checked: "2026-12-18",
    category: "Bébé",
    minimum: 9000,
    percent: 15,
    summary: "Hors Top Ventes et nouveautés. Non cumulable avec le Prix Club.",
  },
  "festive-trousse-2026": {
    gift: true,
    minimum: 9000,
    summary: "Quatre soins et un foulard pour les clients ayant déjà commandé.",
  },
  "xmas-trio-mains-2026": { gift: true, first: true, minimum: 4000 },
  "lea-nature-magie20-hiver-decembre-2026": {
    summary: "Sélection hiver, hors Direct Usine, kits et routines.",
  },
};
const groups: [string, RegExp][] = [
  [
    "Beauté",
    /beaute|cosmet|maquillage|soin|creme|loccitane|parfum|lookfantastic|yesstyle|medicube|ricaud|lea-nature|clarins|stylevana/,
  ],
  ["Bébé", /bebe|beaba|puericulture/],
  ["Animaux", /zooplus|croquette|purina|pedigree/],
  [
    "High-tech",
    /anker|smartphone|electro-depot|informatique|ecouteurs|ordinateur/,
  ],
  ["Mode", /chauss|vetement|mode |daxon|sarenza|sac |bijou|lingerie|caroll/],
  ["Maison", /maison|deco|linge|meuble|saget|matelas|literie/],
  ["Sport", /sport|prozis|isinwheel|velo|trottinette/],
  ["Courses", /cafe|courses|alimentaire|carte-noire/],
  ["Voyage", /sejour|voyage|vacances|hotel/],
];
export function present(o: CodePromoOffer): Deal {
  const b = getOfferBrand(o),
    dest = getOfferDestinationUrl(o);
  const text = clean(o.title + " " + (o.valueLabel || "")),
    info = clean(text + " " + (o.conditions || ""));
  const { affiliateUrl, ...rest } = o;
  void affiliateUrl;
  // Un seuil de port ou de cadeau ne détermine pas le seuil du code principal.
  const mainBenefit =
    o.type === "livraison" || o.type === "cadeau"
      ? text
      : text.split(/\s*[+·]|\blivraison\b|frais de port|cadeau offert/)[0];
  const threshold = mainBenefit.match(
    /(?:des|a partir de|minimum de)\s*(\d+(?:[.,]\d+)?)\s*€/,
  );
  const minimum = threshold
    ? Math.round(Number(threshold[1].replace(",", ".")) * 100)
    : /sans minimum|aucun minimum d.achat requis/.test(info)
      ? 0
      : undefined;
  return {
    ...rest,
    key: o.brandSlug + ":" + o.id,
    name: o.brandName || b?.name || o.brandSlug,
    partner: b?.slug,
    href: dest.startsWith("/go/")
      ? dest
      : dest.startsWith("https://")
        ? getOfferAffiliateUrl(o)
        : "",
    category:
      groups.find(([, r]) => r.test(o.brandSlug + " " + text))?.[0] || "Autres",
    minimum,
    first:
      /premiere commande|1(?:ʳᵉ|ere|re) commande|premier achat|nouveaux clients/.test(
        text,
      ),
    free: /livraison (?:standard )?(?:offerte|gratuite)|frais de port offerts/.test(
      text,
    ),
    gift: /cadeau offert|\+ cadeau|trousse offerte|pochette .*offerte/.test(
      text,
    ),
    immediate: /remise immediate|reduction immediate|remise automatique/.test(
      text,
    ),
    verification:
      /communication partenaire|offre (?:transmise|communiquee) par (?:le marchand|le programme partenaire)/.test(
        info,
      )
        ? "merchant"
        : "review",
    ...rules[o.id],
    ...o.details,
  };
}
export const catalog = [
  ...new Map(
    [...CODE_PROMO_OFFERS, ...CODES_PERMANENTS_OFFERS].map((o) => [
      o.brandSlug + ":" + o.id,
      present(o),
    ]),
  ).values(),
];
