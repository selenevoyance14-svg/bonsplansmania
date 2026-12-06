import { matchesSeasonalKeywords as has } from "./seasonal-match";

type GiftMeta = { title: string; tags?: string[] };
const excluded = ["femme", "feminin", "for her", "pour elle", "fille", "garcon", "enfant", "junior", "bebe", "maman", "fete des meres", "princesse", "epilateur", "epilation", "rouge a levres", "maquillage", "vernis", "manucure", "mascara", "palette yeux", "fond de teint", "soutien gorge"];
const men = ["homme", "for him", "papa", "fete des peres", "monsieur", "grooming", "barbe", "rasage", "rasoir", "tondeuse cheveux", "men expert"];
const neutral = ["casque", "ecouteurs", "enceinte", "smartphone", "montre connectee", "smartwatch", "liseuse", "souris gaming", "clavier gaming", "cafe", "biere", "vin", "chocolat", "gastronomie", "coffret degustation"];

/** Le titre identifie le destinataire ; une description de gamme mixte ne suffit pas. */
export function isFathersDayGift(meta: GiftMeta): boolean {
  if (has(meta.title, excluded)) return false;
  return has(meta.title, men) || has(meta.title, neutral) || has((meta.tags || []).join(" "), ["fete des peres", "cadeau papa", "box homme"]);
}

export function isFathersDayPerfume(meta: GiftMeta): boolean {
  return isFathersDayGift(meta) && has(meta.title, ["parfum", "eau de toilette", "eau de parfum"]) && has(meta.title, ["homme", "for him", "monsieur"]);
}
