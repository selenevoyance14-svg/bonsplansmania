const EXACT_TAGS = new Set([
  // Génériques
  "jouet", "jouets", "jouet-enfant", "jouets-enfants", "jeu", "jeux",
  "cadeau-enfant", "cadeau-jouet", "ludique", "ludotheque",
  // Catégories
  "jeu-de-societe", "jeux-de-societe", "board-game", "carte", "jeu-de-cartes",
  "puzzle", "puzzles",
  "peluche", "peluches", "doudou",
  "poupee", "poupees", "poupon",
  "jouet-educatif", "jouet-eveil", "jouet-construction",
  "voiture-jouet", "circuit-voiture", "petite-voiture",
  "figurine", "figurines",
  "kit-creatif", "loisirs-creatifs",
  // Marques
  "lego", "playmobil", "mattel", "hasbro", "barbie", "hot-wheels",
  "monopoly", "nerf", "ravensburger", "asmodee", "djeco", "haba",
  "vtech", "fisher-price", "schleich", "sylvanian-families",
  "funko", "funko-pop", "squishmallows",
  "pokemon", "pokémon", "disney", "marvel", "star-wars",
  "crayola", "smoby", "play-doh", "bandai", "tiptoi",
]);

const SLUG_TOKENS = [
  "vilac-",
  "-jouet-", "jouet-", "-jouets-",
  "-jeu-de-societe-", "-jeux-societe-", "-jeu-cartes-", "-jeux-cartes-",
  "-puzzle-", "-puzzles-",
  "-peluche-", "-peluches-", "-doudou-",
  "-poupee-", "-poupees-", "-barbie-", "-barbi-",
  "-jouet-educatif-", "-jouet-eveil-", "-construction-",
  "-figurine-", "-figurines-",
  "-kit-creatif-", "-loisirs-creatifs-",
  "lego-", "playmobil-", "mattel-", "hasbro-", "barbie-",
  "hot-wheels-", "monopoly-", "nerf-", "ravensburger-",
  "asmodee-", "djeco-", "haba-", "vtech-", "fisher-price-",
  "schleich-", "sylvanian-", "funko-", "squishmallows-",
  "pokemon-", "disney-", "marvel-", "star-wars-",
  "crayola-", "smoby-", "play-doh-", "bandai-", "tiptoi-",
];

// Exclusions : on évite les overlaps avec d'autres hubs
const EXCLUDED_TOKENS = [
  // Bébé / puériculture pure → reste dans Coin Bébé
  "biberon", "tetine", "tire-lait", "chaise-haute", "poussette", "siege-auto",
  "porte-bebe", "babyphone", "couches-", "lange-",
  // Tech (console / jeu vidéo) → reste dans Coin Tech
  "nintendo-switch-game", "playstation-game", "xbox-game", "ps5-jeu",
];

const EXCLUDED_TAGS_FROM_HERE = new Set([
  "puericulture", "allaitement", "tire-lait", "biberon", "poussette", "siege-auto",
  "babyphone", "tetine", "chaise-haute", "porte-bebe", "cosy-bebe", "lit-bebe",
  "table-a-langer", "couche-bebe", "lait-maternel",
  // Beauté, mode et rentrée disposent déjà de leurs propres univers.
  "beaute", "parfum", "eau-de-toilette", "sac-a-dos-enfant", "montre-enfant",
  "fournitures-scolaires", "papeterie",
  // Matériel professionnel de loisirs créatifs, mais pas jouet enfant.
  "graveur-laser", "decoupe-laser", "laser-co2", "fablab",
]);

const EXCLUDED_CATEGORIES = new Set(["test-gratuit", "test-avis", "concours", "box-beaute"]);

export function isJouetsArticle(meta: { slug?: string; tags?: string[]; category?: string }) {
  if (meta.category && EXCLUDED_CATEGORIES.has(meta.category)) return false;
  const slug = (meta.slug || "").toLowerCase();
  if (EXCLUDED_TOKENS.some((k) => slug.includes(k))) return false;
  const tags = (meta.tags || []).map((t) => t.toLowerCase());
  if (tags.some((t) => EXCLUDED_TAGS_FROM_HERE.has(t))) return false;
  if (tags.some((t) => EXACT_TAGS.has(t))) return true;
  return SLUG_TOKENS.some((k) => slug.includes(k));
}
