const EXACT_TAGS = new Set([
  // Génériques
  "mode", "mode-femme", "mode-homme", "mode-enfant", "vetement", "vetements",
  // Chaussures
  "chaussures", "chaussure", "baskets", "sneakers", "sandales", "bottes", "bottines",
  "tongs", "espadrilles", "mocassins", "derbies", "boots", "tennis",
  "skechers",
  // Montres analogiques (PAS connectees → c'est tech)
  "montre", "montre-homme", "montre-femme", "montre-quartz", "montre-analogique",
  "montre-automatique", "montre-mecanique", "montre-acier",
  // Sacs / bagagerie
  "sac-a-dos", "sac-a-main", "sac-cabine", "sac-voyage",
  "valise", "valise-cabine", "bagage", "bagagerie",
  // Lunettes
  "lunettes", "lunettes-soleil", "lunettes-vue", "ray-ban", "rayban",
  // Vetements
  "t-shirt", "tshirt", "polo", "jean", "jeans", "pull", "sweat", "hoodie",
  "robe", "doudoune", "blouson", "manteau", "veste", "pantalon", "short",
  "costume", "tailleur", "jupe", "blouse", "chemise",
  // Maillots / sous-vetements
  "maillot-bain", "maillot-de-bain", "boxer", "sous-vetements", "lingerie",
  // Accessoires
  "casquette", "chapeau", "ceinture", "portefeuille", "echarpe", "gants",
  // Bijoux
  "bracelet", "bracelet-cuir", "bague", "collier", "boucles-oreilles", "bijou", "bijoux",
]);

const SLUG_TOKENS = [
  // Chaussures
  "-chaussures-", "-baskets-", "-sneakers-", "-sandales-", "-bottes-", "-bottines-",
  "-mocassins-", "-derbies-", "-tongs-", "-boots-",
  // Montres (analogiques uniquement — voir EXCLUDED_SLUGS)
  "-montre-", "-montre-quartz-", "-montre-homme-", "-montre-femme-",
  "-montre-automatique-", "-montre-mecanique-",
  // Sacs / bagagerie
  "-sac-a-dos-", "-sac-a-main-", "-sac-cabine-", "-sac-voyage-", "-sac-isotherme-",
  "-valise-", "-valise-cabine-", "-bagage-", "-bagagerie-",
  // Lunettes
  "-lunettes-soleil-", "-lunettes-", "-ray-ban-", "-rayban-",
  // Vetements
  "-t-shirt-", "-tshirt-", "-polo-", "-jean-", "-jeans-", "-pull-",
  "-doudoune-", "-blouson-", "-manteau-", "-veste-",
  "-robe-", "-jupe-", "-short-", "-pantalon-",
  // Maillots
  "-maillot-bain-", "-maillot-de-bain-", "-boxer-",
  // Accessoires
  "-casquette-", "-bracelet-", "-bague-", "-collier-", "-ceinture-",
];

// Exclusions : tout ce qui doit rester ailleurs
// - bebe → coin bébé
// - montre-connectee / smartwatch / bracelet-activite → coin tech
// - parfum → coin beauté
// - collier-gps → animaux
const EXCLUDED_TOKENS = [
  // Une jupe de sapin est un accessoire de décoration, pas un vêtement.
  "-sapin", "sapin-",
  "bebe-", "-bebe-", "puericulture", "biberon", "poussette", "siege-auto",
  "couches-", "babymoov", "babyphone", "tetine", "chaise-haute",
  "montre-connectee", "smartwatch", "bracelet-activite", "bracelet-connecte",
  "fitbit", "garmin", "pixel-watch", "apple-watch", "galaxy-watch",
  "-parfum-", "parfum-", "eau-de-parfum", "eau-de-toilette",
  "parfums-", "-parfums-", "-beaute-", "beaute-", "-cosmetique-",
  "-maquillage-", "-soin-visage-", "-soins-visage-", "-soin-cheveux-",
  "-glaciere-", "glaciere-", "-sac-isotherme-", "-lunch-box-",
  "-incontinence-", "incontinence-", "-change-ceinture-",
  "collier-gps", "gps-chien", "gps-chat", "tracker-sante",
  // Jouets - un "-robe-" dans un slug Barbie/poupée = jouet, pas mode
  "-barbie-", "barbie-", "-poupee-", "poupee-", "-playmobil-", "playmobil-",
  "-figurine-", "figurine-", "-peluche-", "peluche-",
  "-pat-patrouille-", "pat-patrouille-", "-unicorn-academy-", "unicorn-academy-",
  "-disney-princesse-", "disney-princesse-",
];

const EXCLUDED_TAGS_FROM_HERE = new Set(["puericulture", "allaitement", "tire-lait", "biberon", "poussette", "siege-auto", "babyphone", "tetine", "chaise-haute", "porte-bebe", "cosy-bebe", "lit-bebe", "table-a-langer", "couche-bebe", "lait-maternel"]);

const EXCLUDED_CATEGORIES = new Set(["test-gratuit", "test-avis", "concours", "box-beaute"]);

const BEAUTY_TAGS = new Set([
  "beaute", "kit beaute", "cosmetique", "cosmetiques", "maquillage",
  "soin-visage", "soins-visage", "soin-cheveux", "coiffure", "cheveux",
  "parfum", "parfum femme", "parfum homme", "parfum ete", "eau de parfum",
  "eau de toilette", "skincare", "solaire", "protection solaire",
  "incontinence", "parapharmacie", "glaciere", "glaciere-electrique",
  "sac-isotherme", "isotherme", "lunch-bag",
]);

export function isModeArticle(meta: { slug?: string; tags?: string[]; category?: string }) {
  if (meta.category && EXCLUDED_CATEGORIES.has(meta.category)) return false;
  const slug = (meta.slug || "").toLowerCase();
  if (EXCLUDED_TOKENS.some((k) => slug.includes(k))) return false;
  const tags = (meta.tags || []).map((t) => t.toLowerCase());
  if (tags.some((t) => EXCLUDED_TAGS_FROM_HERE.has(t))) return false;
  if (tags.some((t) => BEAUTY_TAGS.has(t))) return false;
  // Exclure aussi par tag les montres connectées / fitness trackers
  if (tags.some((t) => t === "montre-connectee" || t === "smartwatch" || t === "bracelet-activite" || t === "bracelet-connecte")) return false;
  if (tags.some((t) => EXACT_TAGS.has(t))) return true;
  return SLUG_TOKENS.some((k) => slug.includes(k));
}
