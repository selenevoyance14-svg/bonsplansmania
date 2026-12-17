import type { Article } from "./articles";
import { observed } from "./offer-observation";
import { wheyExample } from "./article-commerce";
import { unit } from "./prozis";

export function priceDate(day: string) {
  return new Date(day).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris" });
}

export function prozisPrice({meta: m, content}: Article) {
  const cents = unit(m.price);
  if (!cents || m.category !== "bon-plan" || m.merchant?.toLowerCase() !== "prozis" ||
      m.expired || m.archiveOnly || /rupture de stock|indisponible/i.test(m.title)) return {};
  const example = m.slug === wheyExample;
  const lines = content.replace(/\*/g, "").split("\n");
  const amount = (label: RegExp) => {
    const row = lines.find(line => line.startsWith("|") && label.test(line.split("|")[1].trim()));
    return unit(row?.split("|")[2]?.trim().match(/^\d+(?:[,.]\d{1,2})?\s*€/)?.[0]);
  };
  const xmas = amount(/^Prix XMAS(?: du modèle noir)?$/i);
  const coded = /Remise avec PROTEIN et BONSMANIA/i.test(content) ? amount(/^Total à payer$/i) : undefined;
  const pair = amount(/^Prix avec le deuxième pot offert$/i);
  const paid = xmas ?? coded ?? pair ?? amount(/^Prix (?:du lot de \d+ g|des \d+ comprimés|du pot|du flacon)$/i)
    ?? (/chocolat au lait/i.test(m.title) ? amount(/^Chocolat au lait, 12 × 80 g$/i) : undefined)
    ?? amount(example ? /^prix après codes/i :
    /^prix (?:affiché|actuel|vérifié|relevé|prozis|du produit|à payer|promotionnel|promo|constaté)/i);
  if (paid !== cents) return {};
  const before = unit(m.prix_origine);
  const reference = amount(example ? /avant codes$/i : /^(prix barré|prix de référence|référence de comparaison)/i);
  const condition = example ? "Exemple avec FREE + BONSMANIA" : coded ? "Avec PROTEIN + BONSMANIA"
    : pair ? "Deuxième pot offert" : xmas ? "Prix XMAS" : "";
  const date = observed(content.replace("Panier Prozis du", "Relevé du"), true) || (m.updated || m.date).slice(0,10);
  return {
    price: before && before > cents && reference === before && !m.price?.includes("au lieu de")
      ? m.price + " au lieu de " + m.prix_origine : m.price,
    priceDay: date,
    priceNote: (condition ? condition + " · " : "") + "Prix de la fiche du " + priceDate(date),
  };
}
