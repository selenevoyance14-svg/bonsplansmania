export type BeautyBox2026 = {
  brand: string;
  name: string;
  price: string;
  value?: string;
  contents: string;
  commitment: string;
  formulas: string[];
  checkedAt: string;
  image: string;
  imageAlt: string;
  articleHref: string;
  merchantHref: string;
};

// Sélection de décembre ; les valeurs de contenu ne sont pas des anciens prix.
export const BEAUTY_BOXES_2026: BeautyBox2026[] = [
  {
    "brand": "Biotyfull Box",
    "name": "Mon Beau Sapin, Roi de Noël",
    "price": "9,90 € les huit box du premier envoi, puis 39,90 €/mois",
    "value": "Valeur annoncée : 232 € pour la box Noël avec engagement",
    "contents": "Sept produits dans la box Noël engagée ; six dans la formule box et calendrier.",
    "commitment": "Engagement douze mois : 448,80 € minimum. Autre formule sans engagement : box et calendrier à 59 €, puis 39,90 €/mois.",
    "formulas": [
      "Abonnement",
      "Engagement 12 mois",
      "Sans engagement",
      "Offre découverte"
    ],
    "checkedAt": "3 décembre 2026",
    "image": "/images/articles/biotyfull-box-decembre-2026.png",
    "imageAlt": "Montage officiel des huit box Biotyfull avec leurs produits et le tarif de lancement du premier mois",
    "articleHref": "/article/biotyfull-box-decembre-noel-2026",
    "merchantHref": "/go/biotyfull-box-decembre-noel-2026"
  },
  {
    "brand": "Blissim",
    "name": "La magie de Noël",
    "price": "18,90 €/mois",
    "value": "Valeur annoncée : jusqu’à 132 €, selon sélection",
    "contents": "Cinq produits et une trousse à bijoux ; sélection en partie personnalisée.",
    "commitment": "Sans engagement, renouvellement automatique. Livraison standard offerte sans suivi.",
    "formulas": [
      "Abonnement",
      "Sans engagement",
      "Personnalisée"
    ],
    "checkedAt": "3 décembre 2026",
    "image": "/images/articles/blissim-box-decembre-2026.jpg",
    "imageAlt": "Présentation de plusieurs variantes de produits de la box Blissim de décembre et de sa trousse fleurie ; tous ne sont pas inclus ensemble",
    "articleHref": "/article/blissim-box-decembre-magie-noel-2026",
    "merchantHref": "/go/blissim-box-decembre-magie-noel-2026"
  },
  {
    "brand": "LOOKFANTASTIC",
    "name": "Beauty Box de décembre",
    "price": "20 € en formule un mois",
    "value": "Valeur annoncée : plus de 70 €",
    "contents": "Six références, en formats standard ou découverte : maquillage, soins et accessoires.",
    "commitment": "Renouvellement automatique. Formule douze mois à 17 €/box : 204 € minimum. Frais de port à vérifier.",
    "formulas": [
      "Abonnement",
      "Formule 1 mois",
      "Formule 12 mois"
    ],
    "checkedAt": "3 décembre 2026",
    "image": "/images/articles/lookfantastic-box-decembre-2026.jpg",
    "imageAlt": "Sélection LOOKFANTASTIC de décembre avec fard Natasha Denona, pinceau Spectrum, huile, masque yeux, tonique et disques nettoyants",
    "articleHref": "/article/lookfantastic-beauty-box-decembre-6-produits-20-euros-2026",
    "merchantHref": "/go/lookfantastic-beauty-box-decembre-6-produits-20-euros-2026"
  },
  {
    "brand": "Mademoiselle Confettis",
    "name": "Noël Pop — 6–12 ans",
    "price": "29,90 € la première box, puis 35,90 €/mois",
    "value": "",
    "contents": "Mousse Nailmatic, vernis Yaka Paris, bracelet, chaussette de Noël, coloriage et gourmandise.",
    "commitment": "Sans engagement. Six mois : 198,90 € minimum ; douze mois : 392,30 € minimum. Livraison offerte en France.",
    "formulas": [
      "Abonnement",
      "Sans engagement",
      "Enfant"
    ],
    "checkedAt": "3 décembre 2026",
    "image": "/images/articles/mademoiselle-confettis-noel-pop-decembre-2026.png",
    "imageAlt": "Une femme et une enfant tiennent un coffret Mademoiselle Confettis décoré pour Noël, avec les promotions de première box",
    "articleHref": "/article/mademoiselle-confettis-noel-pop-decembre-2026",
    "merchantHref": "/go/mademoiselle-confettis-noel-pop-decembre-2026"
  },
  {
    "brand": "Marie Claire",
    "name": "Édition Prestige — My Beauty Factory",
    "price": "49,90 €",
    "value": "Valeur du contenu annoncée : 683,95 €, pas un ancien prix du coffret",
    "contents": "Soins, parfum, gummies et pinceaux ; certaines références en panachage.",
    "commitment": "Achat ponctuel sans abonnement. Frais de livraison à vérifier au panier.",
    "formulas": [
      "Édition limitée",
      "Sans abonnement"
    ],
    "checkedAt": "3 décembre 2026",
    "image": "/images/articles/my-beauty-factory-prestige-decembre-2026.jpg",
    "imageAlt": "Sélection Prestige Marie Claire sur fond rouge avec soins, parfum Rochas, gummies et quatre pinceaux",
    "articleHref": "/article/box-marie-claire-prestige-my-beauty-factory-decembre-2026",
    "merchantHref": "/go/box-marie-claire-prestige-my-beauty-factory-decembre-2026"
  },
  {
    "brand": "Prescription Lab",
    "name": "Un Noël d’Exception",
    "price": "19,90 € la première box, puis 24,90 €/mois",
    "value": "Tarif habituel affiché : 24,90 € ; économie initiale de 5 €",
    "contents": "Six références : parfum Adopt, soins visage et cheveux, exfoliant, huile lèvres et ombre à paupières.",
    "commitment": "Sans engagement, renouvellement automatique. Livraison comprise ; option suivie +3,90 €/mois.",
    "formulas": [
      "Abonnement",
      "Sans engagement"
    ],
    "checkedAt": "3 décembre 2026",
    "image": "https://www.prescriptionlab.com/uploads/edito/cover-6b0eabf591b56.png",
    "imageAlt": "Visuel officiel de la box Prescription Lab Un Noël d’Exception",
    "articleHref": "/article/prescription-lab-noel-exception-decembre-2026",
    "merchantHref": "/go/prescription-lab-noel-exception-decembre-2026"
  },
  {
    "brand": "Belle au Naturel",
    "name": "Cinq soins bio de décembre",
    "price": "34,90 €/box sans engagement",
    "value": "Valeur du contenu annoncée : 106,20 €",
    "contents": "Cinq soins Patyka, Belle Oemine, Aloesol, Coslys et Cultiv.",
    "commitment": "29,90 €/box avec six mois minimum : 179,40 € en relais offert ; domicile +3 €/box. Cadeau ponctuel un mois : 49 €.",
    "formulas": [
      "Abonnement",
      "Sans engagement",
      "Bio",
      "Formats vente",
      "Cadeau"
    ],
    "checkedAt": "3 décembre 2026",
    "image": "/images/articles/belle-au-naturel-box-decembre-2026.png",
    "imageAlt": "Box ouverte Belle au Naturel de décembre avec les cinq soins Patyka, Belle Oemine, Aloesol, Coslys et Cultiv",
    "articleHref": "/article/box-beaute-belle-au-naturel-rituel-printemps-bio-29-90-euros-2026",
    "merchantHref": "/go/box-beaute-belle-au-naturel-rituel-printemps-bio-29-90-euros-2026"
  },
  {
    "brand": "Glowria",
    "name": "Noël Polaire",
    "price": "16,50 € la première box, puis 24,90 €/mois sans engagement",
    "value": "Valeur du contenu annoncée : 166 €",
    "contents": "Six articles, dont deux bijoux Nilaï, palette Bellapierre, parfum et deux soins.",
    "commitment": "Ou 19,90 €/mois ensuite avec douze mois d’engagement : 235,40 € minimum. Livraison standard offerte en France métropolitaine.",
    "formulas": [
      "Abonnement",
      "Sans engagement",
      "Engagement 12 mois",
      "Formats vente"
    ],
    "checkedAt": "3 décembre 2026",
    "image": "https://glowria.com/uploads/box/coverpersonal-6b0e9c0982adf.png",
    "imageAlt": "Présentation officielle des produits de la box Glowria Noël Polaire",
    "articleHref": "/article/glowria-noel-polaire-decembre-2026",
    "merchantHref": "/go/glowria-noel-polaire-decembre-2026"
  }
];
