import type { Edition, Plan } from "./box-plans";
// Relevé France métropolitaine. La première échéance est incluse dans la durée.
const batch = {
  checked: "2026-12-16",
  until: "2026-12-31",
  status: "verified" as const,
};
const december = { ...batch, month: "2026-12" };
const auto = "Mensuelle jusqu’à résiliation";
function subscription(
  id: string,
  months: number,
  first: number,
  next: number,
  delivery: string,
  options: Partial<Plan> = {},
): Plan {
  return {
    id,
    months,
    first,
    next,
    interval: 1,
    shipmentInterval: 1,
    kind: months === 1 ? "flex" : "fixed",
    shipping: 0,
    laterShipping: 0,
    delivery,
    renewal: auto,
    ...options,
  };
}
const unknown = { shipping: null, laterShipping: null };
const single: Plan = {
  ...subscription("coffret", 1, 1, 1, "Port à vérifier", unknown),
  next: null,
  kind: "single",
  renewal: "Aucune",
  direct: true,
};
const photo = (s: string) => "/images/articles/" + s;
const relay = "Relais inclus · domicile +3 € par box";
const standard = "Standard inclus";
const same = "Automatique pour la même durée";
const lf = { ...unknown, renewal: same };
const conf = "Après le terme, à confirmer";
export const editions: Edition[] = [
  {
    ...december,
    slug: "biotyfull-box-decembre-noel-2026",
    brand: "Biotyfull Box",
    name: "Mon Beau Sapin, Roi de Noël",
    source: "https://www.biotyfullbox.fr/abonnement",
    themes: ["Bio", "Soins", "Maquillage"],
    audience: "Pour découvrir les cosmétiques français",
    contents:
      "Huit box au premier envoi, dont sept produits dans celle de Noël.",
    photo: photo("biotyfull-box-decembre-2026.png"),
    alt: "Les huit coffrets Biotyfull du premier envoi",
    pick: "Pour découvrir huit routines en un seul envoi",
    plans: [
      subscription("huit", 12, 990, 3990, "Colissimo inclus", {
        renewal: "Mensuelle sans engagement après 12 mois",
      }),
      subscription("calendrier", 1, 5900, 3990, "Colissimo inclus", {
        contents:
          "Six produits dans la box de Noël et un calendrier de l’Avent, soit 33 produits au total.",
        label: "Box et calendrier",
        reason: "Pour associer la box de Noël et le calendrier de l’Avent",
        photo: photo(
          "biotyfull-box-noel-4-routines-baija-8-90-euros-decembre-2026-sapin.png",
        ),
        alt: "Coffret rouge Mon Beau Sapin décoré pour Noël",
        themes: ["Bio", "Soins", "Maquillage", "Cadeau"],
      }),
    ],
  },
  {
    ...december,
    slug: "blissim-box-decembre-magie-noel-2026",
    brand: "Blissim",
    name: "La magie de Noël",
    source: "https://blissim.fr/box",
    themes: ["Soins", "Maquillage"],
    audience: "Pour une routine personnalisée",
    contents:
      "Cinq produits selon votre profil, dont un soin Sanoflore, et une trousse à bijoux.",
    photo: photo("blissim-box-decembre-2026.jpg"),
    alt: "Sélection de produits possibles dans la trousse fleurie Blissim",
    pick: "Pour des soins adaptés à votre profil beauté",
    plans: [
      subscription("mensuel", 1, 1890, 1890, "Standard sans suivi inclus", {
        direct: true,
      }),
    ],
  },
  {
    ...december,
    slug: "box-marie-claire-prestige-my-beauty-factory-decembre-2026",
    brand: "Marie Claire",
    name: "Édition Prestige",
    source: "https://mybeautyfactory.fr/box/1669-edition-prestige-101226.html",
    themes: ["Cadeau", "Soins", "Parfum", "Maquillage"],
    audience: "Pour offrir sans abonnement",
    contents:
      "Parfum Rochas, soins visage et corps, gummies et pinceaux. Certaines références varient.",
    photo: photo("my-beauty-factory-prestige-decembre-2026.jpg"),
    alt: "Parfum Rochas et produits du coffret Prestige",
    pick: "Pour offrir un parfum et des soins sans abonnement",
    plans: [{ ...single, first: 4990 }],
  },
  {
    ...december,
    slug: "lookfantastic-beauty-box-decembre-6-produits-20-euros-2026",
    brand: "LOOKFANTASTIC",
    name: "Beauty Box de décembre",
    source:
      "https://www.lookfantastic.fr/p/beauty-box/la-beauty-box-de-decembre-d-une-valeur-de-plus-de-70/12636601/",
    themes: ["Soins", "Maquillage"],
    audience: "Pour tester différents formats",
    contents:
      "Six références dont un fard Natasha Denona, un pinceau Spectrum et des soins en format voyage.",
    photo: photo("lookfantastic-box-decembre-2026.jpg"),
    alt: "Fard, pinceau et soins LOOKFANTASTIC",
    plans: [
      subscription("mensuel", 1, 2000, 2000, "Port à vérifier", lf),
      subscription("annuel", 12, 1700, 1700, "Port à vérifier", lf),
      ...[
        [3, 5000],
        [6, 10500],
        [12, 20000],
      ].map(([m, p]) =>
        subscription("avance" + m, m, p, p, "Port à vérifier", {
          ...lf,
          interval: m,
          label: "Prépaiement",
        }),
      ),
    ],
  },
  {
    ...december,
    slug: "mademoiselle-confettis-noel-pop-decembre-2026",
    brand: "Mademoiselle Confettis",
    name: "Noël Pop",
    source: "https://mademoiselleconfettis.com/pages/abonnements",
    themes: ["Enfant", "Cadeau"],
    audience: "Pour les 6 à 12 ans",
    contents:
      "Six surprises dont une mousse lavante Nailmatic, un coloriage de Noël et une papillote.",
    photo: photo("mademoiselle-confettis-noel-2026-offre-actuelle.webp"),
    alt: "Une mère et une enfant ouvrent un coffret Mademoiselle Confettis",
    plans: [
      subscription("libre", 1, 2990, 3590, standard),
      subscription("six", 6, 2690, 3440, standard, { renewal: conf }),
      subscription("douze", 12, 2490, 3340, standard, { renewal: conf }),
    ],
  },
  {
    ...december,
    slug: "prescription-lab-noel-exception-decembre-2026",
    brand: "Prescription Lab",
    name: "Un Noël d’Exception",
    source: "https://www.prescriptionlab.com/",
    themes: ["Parfum", "Soins", "Maquillage"],
    audience: "Pour une routine de fête",
    contents:
      "Six produits dont un parfum Adopt, un sérum cheveux et une huile à lèvres.",
    photo: photo("prescription-lab-noel-exception-contenu-decembre-2026.webp"),
    alt: "Les six produits Prescription Lab autour du coffret bleu",
    plans: [
      subscription("mensuel", 1, 1990, 2490, standard),
      subscription("trimestre", 3, 6180, 6180, standard, {
        interval: 3,
        renewal: same,
      }),
      subscription("annuel", 12, 24720, 24720, standard, {
        interval: 12,
        renewal: same,
      }),
    ],
  },
  {
    ...december,
    slug: "box-beaute-belle-au-naturel-rituel-printemps-bio-29-90-euros-2026",
    brand: "Belle au Naturel",
    name: "La sélection bio",
    source: "https://www.belleaunaturel.fr/s-abonner",
    themes: ["Bio", "Soins"],
    audience: "Pour les adeptes de soins bio",
    contents:
      "Sélection personnalisable de quatre à six soins bio. Le rituel proposé varie selon le mois.",
    photo: "",
    alt: "",
    plans: [
      subscription("mensuel", 1, 3490, 3490, relay),
      subscription("six", 6, 2990, 2990, relay, {
        renewal: "Automatique après six mois",
      }),
      {
        ...single,
        first: 4900,
        shipping: 0,
        direct: false,
        delivery: "Relais ou domicile inclus",
        themes: ["Bio", "Cadeau", "Soins"],
        source: "https://www.belleaunaturel.fr/offrir",
        label: "Un mois cadeau",
        contents:
          "Une seule box de soins bio. Confirmez l’édition expédiée au moment du choix.",
      },
    ],
  },
  {
    ...december,
    slug: "glowria-noel-polaire-decembre-2026",
    brand: "Glowria",
    name: "Noël Polaire",
    source: "https://glowria.com/personal/presentation/glowria",
    themes: ["Parfum", "Soins", "Maquillage"],
    audience: "Pour associer bijoux et beauté",
    contents: "Deux bijoux Nilaï, un parfum, une palette et deux soins.",
    photo: "https://glowria.com/uploads/box/coverpersonal-6b0e9c0982adf.png",
    alt: "Les six produits de Noël Polaire",
    plans: [
      subscription("libre", 1, 1650, 2490, standard),
      subscription("douze", 12, 1650, 1990, standard, {
        renewal: "Mensuelle sans engagement après 12 mois",
      }),
    ],
  },
  {
    ...batch,
    slug: "biotyfull-box-noel-4-routines-baija-8-90-euros-decembre-2026",
    brand: "Biotyfull Box",
    name: "Quatre routines et duo Baïja",
    source: "https://page.biotyfullbox.fr/4pour890",
    themes: ["Soins", "Maquillage"],
    audience: "Pour découvrir Baïja",
    contents:
      "Douze produits dont le duo Baïja et six références dans la routine de Noël.",
    photo: photo(
      "biotyfull-box-noel-4-routines-baija-8-90-euros-decembre-2026.png",
    ),
    alt: "Quatre routines et produits Baïja",
    plans: [
      subscription(
        "routines",
        1,
        890,
        3990,
        "3,90 € au premier envoi puis inclus",
        { shipping: 390, direct: true },
      ),
    ],
  },
  {
    ...batch,
    slug: "box-cosmopolitan-noel-cosmo-glow-my-beauty-factory-2026",
    brand: "Cosmopolitan",
    name: "Cosmo Glow",
    source: "https://mybeautyfactory.fr/box/1668-cosmo-glow-121226.html",
    themes: ["Cadeau", "Maquillage", "Soins"],
    audience: "Pour une mise en beauté festive",
    contents:
      "Treize produits dont des soins visage, des essentiels cheveux et du maquillage.",
    photo: photo("cosmopolitan-noel-cosmo-glow-presentation-2026.webp"),
    alt: "Sélection de Noël Cosmopolitan",
    plans: [{ ...single, first: 2990 }],
  },
  {
    ...batch,
    slug: "box-avantages-rituel-exception-my-beauty-factory-2026",
    brand: "Avantages",
    name: "Rituel d’Exception",
    source: "https://mybeautyfactory.fr/box/1618-rituel-exception-113126.html",
    themes: ["Cadeau", "Soins"],
    audience: "Pour renouveler sa routine visage",
    contents: "Douze produits dont cinq soins pour le visage.",
    photo: photo("box-avantages-rituel-exception-my-beauty-factory-2026.jpg"),
    alt: "Les douze produits du Rituel d’Exception",
    plans: [{ ...single, first: 3490 }],
  },
];
