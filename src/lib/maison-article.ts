const EXACT_TAGS = new Set([
  "chauffage", "chauffe-eau", "four", "hotte", "raclette", "bouilloire", "grille-pain",
  "vaisselle", "ustensiles-cuisine", "entretien-maison", "petit-electromenager",
  // Aspirateurs / robots
  "aspirateur", "aspirateur-balai", "aspirateur-laveur", "aspirateur-sans-fil",
  "aspirateur-robot", "robot-aspirateur", "robot-laveur", "shampouineuse",
  // Cuisine - airfryer
  "airfryer", "friteuse-sans-huile", "friteuse",
  // Cuisine - café
  "machine-cafe", "cafetiere", "cafetiere-filtre", "broyeur-grain", "expresso",
  // Cuisine - autres
  "blender", "mixeur", "mixeur-plongeant", "sorbetiere", "extracteur-de-jus", "slow-juicer",
  "batterie-cuisine", "casserole", "poele", "faitout", "cocotte",
  "robot-cuiseur", "robot-cuisine", "robot-cuiseur-vapeur",
  "machine-pain", "machine-pates", "yaourtiere", "machine-granite", "machine-glace",
  // Ventilation / climatisation / canicule
  "ventilateur", "ventilateur-tour", "ventilateur-plafond", "ventilateur-circulateur",
  "ventilateur-nebuliseur", "brumisateur",
  "climatiseur", "climatiseur-mobile", "climatiseur-portable", "climatisation",
  "purificateur-air", "purificateur-eau",
  "humidificateur", "deshumidificateur",
  // Gros électroménager
  "lave-linge", "seche-linge", "lave-vaisselle", "refrigerateur", "congelateur",
  // Maison entretien
  "nettoyeur", "nettoyeur-sols", "nettoyeur-vapeur",
  "fer-repasser", "centrale-vapeur",
  // Linge & déco
  "linge-de-maison", "drap", "couette", "oreiller", "decoration",
  "canape", "canapé", "sofa", "mobilier-maison",
  // Gammes exclusivement maison (les marques multi-univers comme Dyson,
  // Philips ou Samsung ne suffisent jamais seules à classer un article).
  "ninja-foodi", "ninja-creami", "ninja-slushi", "ninja-crispi",
  "tefal-ingenio", "tefal-duetto", "deebot-t50",
  "hydrofast", "matrix-i9", "matrix-s9",
]);

const SLUG_TOKENS = [
  "-aspirateur-", "-airfryer-", "-friteuse-", "-machine-cafe-", "-cafetiere-",
  "-blender-", "-mixeur-", "-sorbetiere-", "-extracteur-jus-", "-slow-juicer-",
  "-batterie-cuisine-", "-robot-cuiseur-", "-machine-granite-", "-creami-",
  "-ventilateur-", "-climatiseur-", "-brumisateur-", "-nebuliseur-",
  "-purificateur-", "-humidificateur-", "-deshumidificateur-",
  "-shampouineuse-", "-nettoyeur-sols-", "-nettoyeur-vapeur-",
  "-canape-", "-canapé-", "-sofa-",
  "-robot-laveur-", "-robot-aspirateur-", "-aspirateur-laveur-",
  "-foodi-", "-creami-", "-slushi-", "-crispi-", "-ingenio-", "-duetto-",
];

const BEBE_TOKENS = [
  "bebe-", "-bebe-", "puericulture", "biberon", "poussette", "siege-auto",
  "couches-", "babymoov", "babyphone", "tetine", "chaise-haute",
];

const EXCLUDED_TAGS_FROM_HERE = new Set(["puericulture", "allaitement", "tire-lait", "biberon", "poussette", "siege-auto", "babyphone", "tetine", "chaise-haute", "porte-bebe", "cosy-bebe", "lit-bebe", "table-a-langer", "couche-bebe", "lait-maternel"]);

const EXCLUDED_CATEGORIES = new Set(["test-gratuit", "test-avis", "concours", "box-beaute"]);

const BEAUTY_TAGS = new Set([
  "beaute", "coiffure", "cheveux", "soin-cheveux", "seche-cheveux",
  "lisseur", "boucleur", "multistyler", "airwrap", "barbe", "soin-barbe",
  "tondeuse-barbe", "tondeuse-cheveux", "rasage", "epilation", "maquillage",
  "soin-visage", "visage", "parfum", "parfum-femme", "parfum-homme",
]);

const BEAUTY_SLUG_TOKENS = [
  "-airwrap-", "-corrale-", "-lisseur-", "-boucleur-", "-seche-cheveux-",
  "-coiffure-", "-cheveux-", "-barbe-", "-rasoir-", "-epilateur-",
  "-maquillage-", "-parfum-", "-soin-visage-", "-soins-visage-",
];

const TOY_TOKENS = [
  "-lego-", "lego-", "-playmobil-", "playmobil-", "-barbie-", "barbie-",
  "-poupee-", "poupee-", "-figurine-", "figurine-", "-peluche-", "peluche-",
  "-jouet-", "jouet-",
];

export function isMaisonArticle(meta: { slug?: string; tags?: string[]; category?: string }) {
  if (meta.category && EXCLUDED_CATEGORIES.has(meta.category)) return false;
  const slug = (meta.slug || "").toLowerCase();
  if (BEBE_TOKENS.some((k) => slug.includes(k))) return false;
  if (BEAUTY_SLUG_TOKENS.some((k) => slug.includes(k))) return false;
  if (TOY_TOKENS.some((k) => slug.includes(k))) return false;
  // Exclure jardin / piscine
  if (slug.includes("robot-tondeuse") || slug.includes("robot-piscine") || slug.includes("-piscine-") || slug.includes("-jardin-") || slug.includes("-tondeuse-") || slug.includes("-barbecue-") || slug.includes("-bbq-")) return false;
  const tags = (meta.tags || []).map((t) => t.toLowerCase());
  if (tags.some((t) => EXCLUDED_TAGS_FROM_HERE.has(t))) return false;
  if (tags.some((t) => BEAUTY_TAGS.has(t))) return false;
  if (tags.some((t) => EXACT_TAGS.has(t))) return true;
  return SLUG_TOKENS.some((k) => slug.includes(k));
}
