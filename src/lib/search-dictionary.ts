export const corrections: Record<string, string> = {
  prozzis: "Prozis",
  carrefou: "Carrefour",
  bityfull: "Biotyfull",
  loccitane: "L’Occitane",
  ricaut: "Ricaud",
  pousettes: "poussettes",
  pousette: "poussette",
};
export const synonyms: [RegExp, string][] = [
  [/\bsans (?:obligation d )?achat\b/g, "sansachat"],
  [/\bsans (?:abonnement|engagement)\b/g, "sansabonnement"],
  [/\bsans reseaux sociaux\b/g, "sansreseaux"],
  [
    /\b(?:devenir testeur|produits? a tester|tester|tests? gratuits?|testeurs?)\b/g,
    "test",
  ],
  [/\b(?:air fryers?|friteuses? sans huile)\b/g, "airfryer"],
  [/\b(?:nourrissons?|puericulture)\b/g, "bebe"],
  [/\b(?:smartphones?|telephones? portables?)\b/g, "telephone"],
  [/\bcasques? (?:audio|bluetooth|sans fil)\b/g, "casque"],
  [/\bmake ?up\b/g, "maquillage"],
  [/\b(?:remises?|promotions?|reductions?)\b/g, "promo"],
  [/\b(?:idees? (?:de )?cadeaux?|a offrir|cadeaux)\b/g, "cadeau"],
  [/\banti age\b/g, "antiage"],
  [/\bmeres?\b/g, "maman"],
  [/\bjeux\b/g, "jeu"],
];
export const vocabulary =
  "Prozis Carrefour Biotyfull poussette Dyson Clarins LEGO parfum Samsung Nintendo aspirateur tablette casque montre chaussure jouet Amazon maquillage".split(
    " ",
  );
