const EXACT_TAGS = new Set([
  "tech", "high-tech", "smartphone", "smartphone-5g", "telephone",
  "ordinateur", "ordinateur-portable", "laptop", "macbook", "pc-portable", "tablette", "ipad",
  "ecouteurs", "ecouteurs-bluetooth", "casque", "casque-bluetooth", "airpods", "earbuds",
  "montre-connectee", "smartwatch", "pixel-watch", "galaxy-watch", "apple-watch",
  "ecran-pc", "moniteur", "ultrawide",
  "camera", "appareil-photo", "camera-360", "gopro", "insta360",
  "console", "playstation", "xbox", "nintendo", "switch", "nintendo-switch",
  "kindle", "liseuse", "kindle-colorsoft",
  "tv", "television", "ecran",
  "souris", "clavier", "casque-gaming", "gaming",
  "domotique", "maison-connectee", "alexa", "echo-hub", "amazon-echo",
  "mobilite", "mobilite-urbaine", "trottinette-electrique", "trottinette-enfant",
  "trottinette-3-roues", "velo-electrique", "velo-urbain", "fat-bike", "isinwheel",
  "apple", "samsung", "google", "xiaomi", "huawei", "oneplus", "sony", "jbl", "bose", "lg",
  "asus", "dell", "hp", "lenovo", "alienware", "microsoft", "razer", "logitech",
  "pixel-10-pro", "pixel-watch-4", "galaxy-s26", "galaxy-buds3-pro", "galaxy-a35",
  "redmi-note-15-pro", "macbook-air", "puce-m4",
]);

const SLUG_TOKENS = [
  "-smartphone-", "-ordinateur-", "-laptop-", "-macbook-", "-tablette-", "-ipad-",
  "-airpods-", "-pixel-", "-galaxy-", "-iphone-", "-ecouteurs-", "-casque-bluetooth-",
  "-casque-bandeau-",
  "-montre-connectee-", "-smartwatch-", "-pixel-watch-",
  "-ecran-pc-", "-moniteur-", "-ultrawide-",
  "-camera-", "-insta360-", "-gopro-", "-camera-360-",
  "-nintendo-switch-", "-playstation-", "-xbox-",
  "-kindle-", "-liseuse-",
  "-galaxy-buds-", "-redmi-", "-xiaomi-",
  "-echo-hub-", "-amazon-echo-", "-maison-connectee-",
  "-tablette-", "-laptop-", "-ordinateur-portable-",
  "-trottinette-", "-velo-electrique-", "isinwheel-",
];

const BEBE_TOKENS = [
  "bebe-", "-bebe-", "puericulture", "biberon", "poussette", "siege-auto", "babybjorn",
];

// Une caméra, une puce Wi-Fi ou une marque comme LG/Samsung ne suffit pas à
// transformer un appareil ménager, un robot de jardin ou un accessoire pour
// animaux en bon plan high-tech.
const NON_TECH_PRODUCT_TOKENS = [
  "aspirateur", "robot-laveur", "lave-linge", "lave-vaisselle", "refrigerateur",
  "congelateur", "airfryer", "friteuse", "robot-cuiseur", "machine-cafe",
  "robot-tondeuse", "tondeuse-gazon", "robot-piscine", "barbecue", "plancha",
  "distributeur-croquettes", "croquettes-", "litiere-", "arbre-a-chat",
  "gamelle-", "collier-gps-chien", "collier-gps-chat",
];

const EXCLUDED_TAGS_FROM_HERE = new Set(["puericulture", "allaitement", "tire-lait", "biberon", "poussette", "siege-auto", "babyphone", "tetine", "chaise-haute", "porte-bebe", "cosy-bebe", "lit-bebe", "table-a-langer", "couche-bebe", "lait-maternel"]);

const EXCLUDED_CATEGORIES = new Set(["test-gratuit", "test-avis", "concours", "box-beaute"]);

export function isTechArticle(meta: { slug?: string; tags?: string[]; category?: string }) {
  if (meta.category && EXCLUDED_CATEGORIES.has(meta.category)) return false;
  const slug = (meta.slug || "").toLowerCase();
  if (BEBE_TOKENS.some((k) => slug.includes(k))) return false;
  if (NON_TECH_PRODUCT_TOKENS.some((k) => slug.includes(k))) return false;
  const tags = (meta.tags || []).map((t) => t.toLowerCase());
  if (tags.some((t) => EXCLUDED_TAGS_FROM_HERE.has(t))) return false;
  if (tags.some((t) => EXACT_TAGS.has(t))) return true;
  return SLUG_TOKENS.some((k) => slug.includes(k));
}
