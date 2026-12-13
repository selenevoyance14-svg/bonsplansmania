const EXACT_TAGS = new Set([
  // Génériques
  "beaute", "beauté", "parfum", "maquillage", "cosmetique", "cosmétique",
  "soin-visage", "soin-corps", "soin-cheveux", "cheveux", "masque-visage",
  "skincare", "skincare-fridge", "anti-age", "anti-rides", "anti-acne",
  // Box beauté
  "box-beaute", "biotyfull", "glowria", "blissim", "prescription-lab",
  // Enseignes / parapharmacies
  "sephora", "marionnaud", "nocibe", "yves-rocher", "parfumerie",
  "beauty-success", "beautysuccess", "lookfantastic", "notino",
  "perfumes-club", "perfumesclub", "origines-parfums", "originesparfums",
  "parfums-moins-chers", "mademoiselle-bio",
  "cocooncenter", "easypara", "easyparapharmacie",
  // Plateformes K-beauty
  "yesstyle", "stylevana",
  // Marques (top 30)
  "loreal", "l-oreal", "loreal-paris", "garnier", "nivea", "revlon",
  "maybelline", "kerargan", "caudalie", "vichy", "la-roche-posay",
  "weleda", "embryolisse", "biodance", "evoluderm", "boho-green",
  "luxeol", "hairlust", "twentydc", "twenty-dc", "lancome", "clarins",
  "estee-lauder", "yves-saint-laurent", "dior", "chanel", "guerlain",
  "armani", "hugo-boss", "paco-rabanne",
  // Marques classiques additionnelles
  "cerave", "biotherm", "clinique", "dove", "nuxe", "erborian",
  "kerastase", "kérastase", "olaplex", "mixa", "kiehls", "kiehl-s",
  "elizabeth-arden", "kiko", "kiko-milano", "lierac", "topicrem",
  "the-ordinary", "ordinary", "aveda", "schwarzkopf", "gliss",
  "herbal-essences", "head-shoulders", "franck-provost", "mugler",
  "thierry-mugler", "hermes-parfum", "oulac", "nyx", "makeup-revolution",
  "revitalash", "poderm", "coco-eve", "cocunat", "melvita",
  "jeanne-en-provence", "bioderma", "avene", "avène", "eucerin",
  "uriage", "sanoflore", "cattier", "sisley", "filorga", "sanogyl",
  // Marques K-beauty
  "cosrx", "medicube", "beauty-of-joseon", "anua", "laneige", "isntree",
  "numbuzin", "skin1004", "round-lab", "torriden", "banila-co",
  "innisfree", "missha", "tocobo", "iunik", "purito", "mizon",
  "dalba", "heimish", "etude", "mary-may", "marymay", "axis-y",
  "derma-b", "centellian24", "beplain", "bring-green", "mixsoon",
  "scinic", "vt-cica", "some-by-mi", "sulwhasoo",
  "kbeauty", "k-beauty", "coreen", "coréen", "skincare-coreen",
  // Marques bio FR
  "lea-nature", "léa-nature", "so-bio-etic", "so'bio", "sobio",
  "jonzac", "bioregena", "belle-au-naturel", "huygens", "baija",
  "patyka", "algologie", "acorelle", "arista", "garancia", "nubiance",
  "ixage", "marilou-bio", "florame", "solinotes", "aroma-zone",
  "loccitane", "l-occitane", "rituals", "phyt-s", "phyts", "endro",
  "centifolia", "dr-hauschka", "hauschka", "pranarom",
  // Actifs / concepts K-beauty
  "pdrn", "snail-mucin", "snail", "centella", "cica", "hanbang", "riz-fermente",
  "niacinamide", "retinol", "rétinol", "peptides", "collagene", "collagène",
  "acide-hyaluronique", "acide-salicylique", "acide-glycolique",
  "acide-tranexamique", "bakuchiol",
  "toner", "essence-visage", "essence-coreenne", "sheet-mask",
  // Cheveux / kératine
  "keratine", "argan", "shampoing", "apres-shampoing", "masque-cheveux",
  // Coiffure / hair styling
  "seche-cheveux", "sèche-cheveux", "lisseur", "boucleur",
  "brosse-chauffante", "brushing", "dyson-airwrap",
  "dyson-corrale", "ghd", "ukliss", "cecotec-bamba", "aowoka",
  "haokoo", "bopcal",
  // Autres
  "rouge-a-levres", "fond-de-teint", "fards-paupieres", "mascara",
  "vernis-ongles", "soin-solaire", "auto-bronzant",
  // Hygiène / dentifrice / dépilation
  "dentifrice", "dentifrice-solide", "hygiene-dentaire",
  "deodorant", "déodorant", "deodorant-naturel",
  "epilation", "épilation", "coloration", "teinture-cheveux",
  "manucure", "pedicure", "nail-art", "vernis-gel",
  "colgate", "signal", "oral-b", "veet",
  // Formes / types produit
  "eau-micellaire", "eau-thermale", "eau-de-rose", "brume-parfumee",
  "fluide-visage", "lait-corps", "lait-demaquillant",
  "demaquillant", "démaquillant", "tonique", "peeling",
  "creme-solaire", "cremes-solaires", "protection-solaire",
  "aftersun", "after-sun", "spf",
  // Soin homme : tondeuses cheveux/barbe/corps, rasoirs, épilateurs
  "soin-homme", "barbe", "tondeuse-cheveux", "tondeuse-barbe", "tondeuse-corps",
  "tondeuse-multifonction", "rasoir", "rasoir-electrique", "epilateur",
  "huile-barbe", "soin-barbe",
  // Marques soin/épilation/coiffure
  "babyliss", "babylissmen", "remington", "andis", "wahl", "moser",
  "philips-series", "braun", "braun-silk-epil", "gillette", "gillette-labs",
  "rowenta-beauty", "foreo",
]);

const SLUG_TOKENS = [
  "-beaute-", "beaute-", "-beauty-", "parfum-", "-parfum-", "maquillage-",
  "cosmetique-", "soin-visage", "soin-corps", "soin-cheveux", "masque-visage",
  "biotyfull", "glowria", "blissim", "prescription-lab", "sephora", "marionnaud",
  "nocibe", "yves-rocher", "kerargan", "biodance", "evoluderm", "boho-green",
  "luxeol", "hairlust", "twentydc", "twenty-dc", "caudalie", "weleda",
  "vichy", "la-roche-posay", "embryolisse",
  // Enseignes / parapharmacies
  "beauty-success-", "beautysuccess-", "lookfantastic-", "notino-",
  "perfumes-club-", "perfumesclub-", "origines-parfums-", "originesparfums-",
  "parfums-moins-chers-", "mademoiselle-bio-",
  "cocooncenter-", "easypara-", "easyparapharmacie-",
  // Plateformes K-beauty
  "yesstyle-", "-yesstyle-", "stylevana-",
  "loreal-", "garnier-", "-nivea-", "nivea-", "revlon-", "maybelline-", "lancome-",
  "clarins", "yves-saint-laurent", "dior-parfum", "chanel-parfum", "guerlain",
  "armani-parfum", "hugo-boss-parfum", "paco-rabanne",
  // Marques classiques additionnelles
  "cerave-", "-cerave-", "biotherm-", "-biotherm-", "clinique-", "-clinique-",
  "dove-", "-dove-", "nuxe-", "-nuxe-", "erborian-", "-erborian-",
  "kerastase-", "-kerastase-", "olaplex-", "mixa-", "-mixa-",
  "kiehls-", "kiehl-s-", "elizabeth-arden-", "kiko-", "lierac-",
  "topicrem-", "the-ordinary-", "-ordinary-", "aveda-",
  "schwarzkopf-", "gliss-", "herbal-essences-", "head-shoulders-",
  "franck-provost-", "mugler-", "thierry-mugler-", "terre-hermes-",
  "oulac-", "nyx-", "makeup-revolution-", "revitalash-", "poderm-",
  "coco-eve-", "cocunat-", "melvita-", "-melvita-",
  "jeanne-en-provence-", "bioderma-", "-bioderma-", "avene-", "-avene-",
  "eucerin-", "uriage-", "sanoflore-", "cattier-",
  "sisley-", "filorga-", "sanogyl-",
  // Marques K-beauty
  "cosrx-", "-cosrx-", "medicube-", "-medicube-",
  "beauty-of-joseon-", "anua-", "-anua-", "laneige-", "-laneige-",
  "isntree-", "-isntree-", "numbuzin-", "skin1004-",
  "round-lab-", "torriden-", "banila-co-", "innisfree-", "missha-",
  "tocobo-", "iunik-", "purito-", "mizon-", "dalba-", "heimish-",
  "etude-", "mary-may-", "marymay-", "axis-y-", "derma-b-", "centellian24-",
  "beplain-", "bring-green-", "mixsoon-", "scinic-", "vt-cica-", "some-by-mi-",
  "sulwhasoo-",
  "-kbeauty-", "kbeauty-", "-k-beauty-",
  // Marques bio FR
  "lea-nature-", "so-bio-etic-", "sobio-", "jonzac-", "-jonzac-",
  "bioregena-", "belle-au-naturel-", "huygens-", "baija-", "-baija-", "patyka-",
  "algologie-", "acorelle-", "arista-", "garancia-", "nubiance-", "ixage-",
  "marilou-bio-", "florame-", "solinotes-", "aroma-zone-",
  "loccitane-", "l-occitane-", "rituals-",
  "endro-", "centifolia-", "dr-hauschka-", "hauschka-", "pranarom-",
  // Actifs / concepts K-beauty
  "-pdrn-", "pdrn-", "-snail-", "snail-", "-centella-", "centella-",
  "-cica-", "cica-", "hanbang-",
  "-niacinamide-", "-retinol-", "retinol-",
  "-peptides-", "-collagene-", "collagene-",
  "-acide-hyaluronique-", "acide-hyaluronique-",
  "-acide-salicylique-", "acide-salicylique-",
  "-bakuchiol-", "bakuchiol-",
  "-toner-", "toner-", "-essence-visage-", "-sheet-mask-",
  "keratine", "argan-", "shampoing", "apres-shampoing", "masque-cheveux",
  // Coiffure / hair styling
  "-seche-cheveux-", "seche-cheveux-", "-lisseur-", "lisseur-",
  "-boucleur-", "boucleur-", "-brosse-chauffante-", "-brushing-",
  "dyson-", "-dyson-", "-airwrap-", "dyson-airwrap-",
  "dyson-corrale-", "ghd-", "-ghd-", "ukliss-",
  "cecotec-bamba-", "aowoka-", "haokoo-", "bopcal-",
  "rouge-a-levres", "fond-de-teint", "fards-paupieres", "mascara-",
  "vernis-ongles", "auto-bronzant",
  // Hygiène / dentifrice / dépilation
  "-dentifrice-", "dentifrice-", "-deodorant-", "deodorant-",
  "-epilation-", "-coloration-", "coloration-", "-teinture-",
  "-manucure-", "manucure-", "-nail-art-", "vernis-gel-",
  "colgate-", "signal-", "oral-b-", "veet-",
  // Formes / types produit
  "eau-micellaire-", "eau-thermale-", "eau-de-rose-",
  "brume-parfumee-", "-fluide-", "lait-corps-", "lait-demaquillant-",
  "demaquillant-", "-tonique-", "-peeling-",
  "creme-solaire-", "-cremes-solaires-", "protection-solaire-",
  "-aftersun-", "after-sun-", "-spf-", "spf-",
  // Soin homme : tondeuses, rasoirs, épilateurs
  "-tondeuse-cheveux-", "-tondeuse-barbe-", "-tondeuse-corps-",
  "-tondeuse-multifonction-", "-rasoir-", "-rasoir-electrique-",
  "-epilateur-", "-huile-barbe-", "-soin-barbe-", "-soin-homme-",
  "babyliss-", "remington-", "andis-", "wahl-",
  "braun-silk-epil-", "braun-series-", "gillette-",
  "philips-series-", "foreo-",
];

// Slugs à exclure : Coin bébé / puériculture (ne doivent pas remonter en Beauté
// même si jamais un tag "soin-" matchait par erreur)
const BEBE_TOKENS = [
  "hipp-bio-promos-",
  "bebe-", "-bebe-", "puericulture", "biberon", "poussette", "siege-auto",
  "babyboom", "babycook", "babyphone", "tire-lait", "chaise-haute", "cododo",
  "berceau", "tetine", "landau", "mamadvisor", "consobaby",
  "couche-", "couches-", "-pingo-", "ptits-dessous-so-bamboo", "lingette-bebe", "doudou-", "-doudou-",
  "pukylino", "puky-", "porteur-", "jouet-eveil", "cadeau-naissance",
];

// Slugs à exclure : catégories qui matchent par erreur des tokens beauté
// - isotoner matche "toner-" (K-beauty toner)
// - calor-easygliss matche "gliss-" (marque cheveux Gliss)
// - jouets Barbie/Monster High/Rainbow High : univers jouet, pas beauté
// - électroménager (fer à repasser, aspirateur, etc.)
const NON_BEAUTE_TOKENS = [
  // Les aéroglisseurs LEGO ne sont pas des lisseurs pour cheveux.
  "lego-", "-lego-",
  // Montres Braun : accessoires de mode, distincts des rasoirs de la marque.
  "braun-chronographe-",
  // Gamme Dyson V8 : aspirateurs, distincts des appareils de coiffure.
  "dyson-v8-",
  "dyson-v15-",
  // Rentrée scolaire (Greenweez vend aussi des articles hors beauté)
  "cartable-", "-cartable-", "sac-dos-dinosaure-bleu",
  // Accessoires plage/jardin
  "isotoner", "parasol-plage", "-parasol-", "parasol-jardin",
  "tente-plage", "tente-jardin", "-hamac-", "hamac-",
  // Jouets
  "vilac-",
  "puzzle-", "puzzles-", "-puzzle-", "-puzzles-",
  "-barbie-", "barbie-", "monster-high-", "rainbow-high-",
  "-poupee-", "poupee-", "-jouet-", "jouet-",
  // Électroménager
  "fer-repasser", "fer-a-repasser", "easygliss", "aspirateur",
  "spot-scrub", "aspirateur-robot", "robot-aspirateur", "robot-laveur",
  "lave-linge", "lave-vaisselle", "refrigerateur", "congelateur",
  "micro-ondes", "cuisiniere", "hotte-", "-hotte-",
  "climatiseur", "ventilateur-", "ninja-autobarista-",
  // Déco maison (parfum d'ambiance ≠ parfum beauté)
  "diffuseur-parfum", "diffuseur-de-parfum", "parfum-ambiance", "parfum-d-ambiance",
];

// Policy 2026-07 : le Coin Beauté agrège les bons plans purs.
// On exclut toutes les catégories qui ont leur propre page dédiée
// (test-gratuit → /categorie/test-gratuit, concours → /categorie/concours,
// box-beaute → /categorie/box-beaute, test-avis → /categorie/test-avis,
// comparatif → /categorie/comparatif, calendrier-avent → /categorie/calendrier-avent,
// code-promo → /categorie/code-promo).
// Restent : bon-plan (cœur), beaute (conseils/tests), selection (hubs).
const EXCLUDED_CATEGORIES = new Set<string>([
  "test-gratuit", "concours", "box-beaute", "test-avis", "comparatif",
  "calendrier-avent", "code-promo",
]);

export function isBeauteArticle(meta: { slug?: string; tags?: string[]; category?: string }) {
  if (meta.category && EXCLUDED_CATEGORIES.has(meta.category)) return false;
  const slug = (meta.slug || "").toLowerCase();
  // Exclure d'office si c'est un article bébé/puériculture
  if (BEBE_TOKENS.some((k) => slug.includes(k))) return false;
  // Exclure les accessoires plage/jardin (faux positifs comme isotoner→toner)
  if (NON_BEAUTE_TOKENS.some((k) => slug.includes(k))) return false;

  const tags = (meta.tags || []).map((t) => t.toLowerCase());
  if (tags.some((t) => EXACT_TAGS.has(t))) return true;
  return SLUG_TOKENS.some((k) => slug.includes(k));
}
