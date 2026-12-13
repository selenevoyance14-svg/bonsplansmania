// Filtre ultra-strict : tag exact OU slug contient token dédié bébé.
// Jamais de match sur title/description (trop permissif, pollue avec maquillage/mode).
const EXACT_TAGS = new Set([
  "bebe", "bébé", "puericulture", "puériculture", "maternite", "maternité", "allaitement", "babyboom",
  "grossesse", "parent-bebe", "bebeboutik", "babybjorn", "babybjörn",
  "beaba", "béaba", "chicco", "maxi-cosi", "momcozy",
  "couche", "couches", "couches-bebe", "couches bébé", "couches-ecologiques",
  "couches écologiques", "culottes-apprentissage", "culottes apprentissage",
  "lingettes-bebe", "lingettes bébé", "lait-infantile", "lait infantile",
]);
const SLUG_TOKENS = [
  "hipp-bio-promos-",
  "bebe-", "-bebe-", "puericulture", "biberon", "poussette", "siege-auto",
  "babyboom", "babycook", "babyphone", "tire-lait", "chaise-haute", "cododo",
  "landau", "allaitement", "mamadvisor", "bebeboutik", "berceau", "tetine",
  "vertbaudet-bebe", "babybjorn", "baby-bjorn", "beaba-", "chicco-",
  "maxi-cosi-", "momcozy-", "table-langer", "table-a-langer", "rehausseur-chaise",
  "transat-balance", "tour-observation", "couche-", "couches-",
  "culotte-apprentissage", "lingettes-bebe", "lait-infantile",
  "sucette-medicament", "trousse-soin-bebe", "chariot-marche", "draisienne",
];

const EXCLUDED_CATEGORIES = new Set(["test-gratuit", "test-avis", "concours", "box-beaute"]);

export function isBebeArticle(meta: { slug?: string; tags?: string[]; category?: string }) {
  if (meta.category && EXCLUDED_CATEGORIES.has(meta.category)) return false;
  const tags = (meta.tags || []).map((t) => t.toLowerCase());
  if (tags.includes("hors-bebe")) return false;
  if (tags.some((t) => EXACT_TAGS.has(t))) return true;
  const slug = (meta.slug || "").toLowerCase();
  if (slug.startsWith("bebe-")) return true;
  return SLUG_TOKENS.some((k) => slug.includes(k));
}
