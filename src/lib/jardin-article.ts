const EXACT_TAGS = new Set([
  // Tondeuses (gazon uniquement — pas cheveux / barbe / corps)
  "robot-tondeuse", "tondeuse-gazon", "tondeuse-thermique", "tondeuse-autoportee", "tracteur-tondeuse",
  // Piscine
  "piscine", "robot-piscine", "aspirateur-piscine", "spa", "jacuzzi",
  "entretien-piscine", "chlore-piscine", "pompe-piscine", "filtre-piscine",
  // BBQ
  "barbecue", "bbq", "plancha", "fumoir", "grill",
  // Outils jardin
  "outils-jardin", "outil-jardin", "taille-haie", "tronconneuse", "souffleur",
  "debroussailleuse", "scarificateur", "broyeur-vegetaux",
  // Mobilier
  "mobilier-outdoor", "mobilier-jardin", "salon-jardin", "table-jardin",
  "chaise-jardin", "transat", "hamac", "parasol", "tonnelle", "pergola",
  // Nettoyage
  "nettoyeur-haute-pression", "karcher",
  // Plantes / déco
  "plantes", "pot-jardin", "decoration-jardin", "luminaire-exterieur",
  // Marques
  "worx", "segway", "segway-navimow", "navimow-x420", "navimow-i210",
  "husqvarna", "gardena", "karcher", "stihl", "ryobi", "ego",
  "aiper", "wybot", "medoxa", "ecoflow", "wave-3",
  "black-decker", "bxpw1500pe",
  // Outdoor / camping
  "camping", "outdoor", "glaciere-electrique", "tente-jardin",
  // Animaux / animalerie (Yann préfère ranger ici)
  "animaux", "animalerie", "chat", "chien", "chats", "chiens",
  "arbre a chat", "arbre à chat", "arbre-a-chat", "grattoir-chat",
  "litiere", "litière", "litiere-chat", "bac-litiere",
  "maison-toilette-chat", "litiere-autonettoyante",
  "niche-chien", "niche-chat", "cage-chat", "cage-chien",
  "gamelle", "gamelle-chat", "gamelle-chien", "distributeur-croquettes",
  "croquettes", "pate-chat", "pate-chien", "alimentation-animaux",
  "collier-gps", "collier-chat", "collier-chien", "tracker-animaux",
  "jouet-chat", "jouet-chien", "harnais-chien", "laisse-chien",
  "aquarium", "terrarium", "cage-rongeur", "nac",
  "feandrea", "tractive", "kippy", "zooplus", "edgard-cooper",
  "gitelsnour", "pawhut", "petkit", "ubpet", "savic", "flamingo",
  "royal-canin", "purina", "pro-plan", "ultra-premium-direct",
  "catit", "jummico", "palnests",
]);

const SLUG_TOKENS = [
  "-robot-tondeuse-", "-tondeuse-gazon-", "-tondeuse-autoportee-", "-tondeuse-thermique-", "-tracteur-tondeuse-",
  "-robot-piscine-", "-piscine-", "-spa-",
  "-barbecue-", "-bbq-", "-plancha-", "-fumoir-",
  "-mobilier-outdoor-", "-mobilier-jardin-", "-salon-jardin-",
  "-parasol-", "-tonnelle-", "-transat-", "-hamac-",
  "-nettoyeur-haute-pression-", "-taille-haie-", "-tronconneuse-",
  "-souffleur-", "-debroussailleuse-",
  "-glaciere-electrique-", "-glaciere-",
  "-camping-", "-bivouac-",
  "segway-navimow-", "worx-vision-", "aiper-", "wybot-", "medoxa-",
  "ecoflow-wave-",
  // Animaux / animalerie
  "-arbre-a-chat-", "-litiere-", "-bac-litiere-", "-niche-chien-", "-niche-chat-",
  "-gamelle-", "-distributeur-croquettes-", "-croquettes-",
  "-collier-gps-", "-collier-chat-", "-collier-chien-",
  "-jouet-chat-", "-jouet-chien-", "-harnais-chien-", "-laisse-chien-",
  "-aquarium-", "-terrarium-", "-cage-rongeur-",
  "feandrea-", "tractive-", "kippy-", "zooplus-", "gitelsnour-",
  "pawhut-", "petkit-", "ubpet-", "savic-", "flamingo-", "catit-",
  "jummico-", "palnests-", "edgard-cooper-",
];

const BEBE_TOKENS = [
  "bebe-", "-bebe-", "puericulture", "biberon", "poussette", "siege-auto",
  "couches-", "babymoov", "babybjorn", "baby-bjorn", "transat-balance",
  "beaba-", "chicco-", "maxi-cosi-", "momcozy-",
];

// Exclusions pour éviter les faux positifs (tondeuse cheveux/barbe matchait "tondeuse")
const EXCLUDED_TOKENS = [
  "-tondeuse-cheveux-", "-tondeuse-barbe-", "-tondeuse-corps-",
  "-tondeuse-multifonction-", "tondeuse-cheveux", "tondeuse-barbe",
  "-cheveux-", "-barbe-", "-rasoir-",
  // Jouets qui contiennent par hasard « piscine », « jardin » ou « animaux ».
  "-lego-", "lego-", "-playmobil-", "playmobil-", "-barbie-", "barbie-",
  "-poupee-", "poupee-", "-figurine-", "figurine-", "-peluche-", "peluche-",
];

const EXCLUDED_TAGS_FROM_HERE = new Set(["puericulture", "allaitement", "tire-lait", "biberon", "poussette", "siege-auto", "babyphone", "tetine", "chaise-haute", "porte-bebe", "cosy-bebe", "lit-bebe", "table-a-langer", "couche-bebe", "lait-maternel", "play-doh", "barbie", "poupee", "mattel", "beaute", "beauté", "soin-corps"]);

const EXCLUDED_CATEGORIES = new Set(["test-gratuit", "test-avis", "concours", "box-beaute"]);

export function isJardinArticle(meta: { slug?: string; tags?: string[]; category?: string }) {
  if (meta.category && EXCLUDED_CATEGORIES.has(meta.category)) return false;
  const slug = (meta.slug || "").toLowerCase();
  const tags = (meta.tags || []).map((t) => t.toLowerCase());
  // Certains accessoires animaliers contiennent « siege-auto » dans leur slug.
  // Le tag explicite hors-bebe permet de les conserver dans Jardin & animaux.
  if (!tags.includes("hors-bebe") && BEBE_TOKENS.some((k) => slug.includes(k))) return false;
  if (EXCLUDED_TOKENS.some((k) => slug.includes(k))) return false;
  if (tags.some((t) => EXCLUDED_TAGS_FROM_HERE.has(t))) return false;
  // Exclure par tag les tondeuses cheveux/barbe
  if (tags.some((t) => t.includes("cheveux") || t.includes("barbe") || t.includes("rasoir"))) return false;
  if (tags.some((t) => EXACT_TAGS.has(t))) return true;
  return SLUG_TOKENS.some((k) => slug.includes(k));
}
