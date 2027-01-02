export const DIRECT_DEAL_CATEGORIES = new Set([
  "bon-plan",
  "bon-plan-beaute",
  "box-beaute",
  "code-promo",
  "calendrier-avent",
  "calendrier",
]);

/** Libellé commun utilisé lorsqu'un article ne définit pas son propre CTA. */
export const DEFAULT_OFFER_CTA = "Profiter de l’offre";

// Le flux par ASIN ne distingue pas l’offre du vendeur Inter-Stellar.
export const eaconnSellerOffer = "telescope-eaconn-70-400-mm-amazon-2026";
const AMAZON_PRICE_HIDDEN_SLUGS = new Set([
  eaconnSellerOffer,
  "aowoka-seche-cheveux-professionnel-ionique-160000-rpm-59-99-euros-amazon-moins-54-pourcent",
  "bon-plan-amazon-bioderma-crealine-huile-micellaire-2026",
  "bon-plan-vivirofex-masque-collagene-hydrogel-hydratation-promo-amazon-2026",
  "bon-plan-masque-led-7-couleurs-nourished-210-euros-amazon-2026",
  "bons-plans-amazon-bebe-mai-2026-hub-puericulture",
  "bons-plans-coupons-amazon-mardi-29-septembre-2026",
  "guide-malin-bebe-equiper-sans-se-ruiner-2026",
]);

/** Les sélections multi-produits et quelques exceptions éditoriales ne doivent pas afficher un prix Amazon unique. */
export function shouldHideAmazonPrice(slug: string): boolean {
  return slug.startsWith("meilleurs-bons-plans-") || AMAZON_PRICE_HIDDEN_SLUGS.has(slug);
}

export function isOfferExpired({
  expired,
  endDate,
}: {
  expired?: boolean;
  endDate?: string;
}): boolean {
  if (expired === true) return true;
  if (!endDate) return false;
  const endTime = new Date(`${endDate}T23:59:59`).getTime();
  return Number.isFinite(endTime) && endTime < Date.now();
}

export function hasDirectMerchantCta({
  category,
  affiliateUrl,
  expired,
  endDate,
}: {
  category: string;
  affiliateUrl?: string;
  expired?: boolean;
  endDate?: string;
}): boolean {
  return (
    DIRECT_DEAL_CATEGORIES.has(category) &&
    !isOfferExpired({ expired, endDate }) &&
    typeof affiliateUrl === "string" &&
    /^https?:\/\//i.test(affiliateUrl)
  );
}

export const glowriaRoutines = "glowria-4-routines-12-euros-sans-engagement-juin-2026";
export const biotyfullChristmas = "biotyfull-box-jour-de-chance-noel-vip-calendrier-2026";
export const prescriptionLabChristmas = "prescription-lab-jour-de-chance-3-box-noel-decembre-2026";
export const pricedBoxOffers = new Set([glowriaRoutines, biotyfullChristmas, prescriptionLabChristmas]);
export const wheyExample = "prozis-whey-opportunity-free-bonsmania-decembre-2026";
export function multipleChoices(content: string, supportAliases: readonly string[] = []) {
  return new Set(Array.from(content.matchAll(/(?:\(|href=["'])\/go\/([\w.-]+)/gi), m => m[1]).filter(alias => !supportAliases.includes(alias))).size > 1;
}
export function purchaseTerms({meta,content}: {meta:{slug:string;title:string;description:string;price?:string;schemaProduct?:boolean;category?:string;deal?:unknown;priceReview?:import("./price-review").PriceReview},content:string}) {
  if (meta.deal) return "";
  if (meta.slug === "bon-plan-igraal-top-cashback-samsung-15-smartbox-lidl-mars-2026") return "";
  if (meta.slug === "cdiscount-noel26-leapmove-pat-patrouille") return "Code NOEL26 · 50 % de remise immédiate sur le moins cher des deux jouets éligibles";
  if (meta.priceReview) return meta.priceReview.note;
  if (meta.slug === biotyfullChristmas) return "Réservé aux abonnés · Achat à l’unité sans reconduction";
  if (meta.slug === "prescription-lab-nouvel-an-3-box-janvier-2027") return "9,90 € le 1er mois, engagement 12 mois, total minimum 283,80 €";
  if (meta.slug === prescriptionLabChristmas) return "Tarif du 13 décembre · Abonnement à 24,90 € par box dès le deuxième mois";
  if (meta.slug === wheyExample) return "Exemple de panier après deux codes";
  const text = [meta.title,meta.description,meta.price,content].join(" ")
    .replace(/https?:\/\/[^\s)]+/gi, " ")
    // Neutraliser la négation localement pour conserver un éventuel autre code.
    .replace(/\b(?:sans|aucun)\s+(?:code(?:\s+promo(?:tionnel)?)?|coupon)\b(?:\s+ni\s+(?:coupon|code(?:\s+promo)?))?/gi, " ");
  // Une offre secondaire ne définit pas les conditions de toute la sélection.
  const selection = meta.schemaProduct === false && !meta.price &&
    meta.category !== "box-beaute" && multipleChoices(content);
  const subscriptionText = (selection ? [meta.title, meta.description].join(" ") : text)
    .replace(/(?:sans|aucun|ni|pas d[’'])\s*abonnements?\b|\babonnement (?:facultatif|optionnel)|abonnez-vous à (?:notre|la) newsletter/gi, " ");
  const conditions = [
    [/cagnotte|sur (?:la |votre )?carte|fidélité|avantage carte/i,"Avantage carte à vérifier"],
    [/rembours(?:és?|ement)|\bodr\b/i,"Remboursement à confirmer"],
    [/\babonnements?\b|abonnez-vous/i,"Conditions d’abonnement",subscriptionText],
    [/coupon|\bcode (?:promo|[A-Z0-9]*[0-9][A-Z0-9]*)\b/i,"Code ou coupon à vérifier"],
    [/remise immédiate/i,"Remise immédiate"],
  ] as const;
  return conditions.filter(([pattern,,source]) => pattern.test(source ?? text)).map(([,label]) => label).join(" · ");
}
export function withoutAmount(title:string) {
  return title.replace(/\s+(?:(?:à partir de|dès|à|pour|de|au lieu de|passe à)\s+)?(?:environ\s+)?\d[\d .,  ]*[€%].*$/i,"").trim() || "Détails de l’offre";
}
