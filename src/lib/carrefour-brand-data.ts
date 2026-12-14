import fs from "node:fs";
import matter from "gray-matter";
import type { Article } from "./articles";
import { CODE_PROMO_OFFERS, getOfferAffiliateAlias } from "./code-promo-offers";
import { observed } from "./offer-observation";
import { reviewDue } from "./gift-freshness";
import { withoutAmount } from "./article-commerce";
import { isJouetsArticle } from "./jouets-article";
import { isMaisonArticle } from "./maison-article";
import { isBeauteArticle } from "./beaute-article";
import {
  type Campaign,
  type Row,
  benefits,
  departments,
} from "./carrefour-brand";

// Validation éditoriale de la page marque uniquement. Conditions Carrefour reçues le 5 décembre.
// Pour renouveler, sélectionner une offre du catalogue et valider à nouveau ce résumé.
// Pour une opération sans code, omettre code et expliquer le geste dans terms.
const approved: {
  id: string;
  code?: string;
  starts: string;
  expires: string;
  value: string;
  title: string;
  terms: string;
} = {
  id: "carrefour-magie20-premieres-commandes-decembre-2026",
  code: "MAGIE20",
  starts: "2026-11-30T00:00:00+01:00",
  expires: "2026-12-31T23:59:59+01:00",
  value: "20 €",
  title: "20 € dès 80 € sur votre première commande",
  terms:
    "En Drive, livraison à domicile ou Express, sur le site ou l’appli. Une fois par personne, non cumulable. Seuil hors remises immédiates, livraison et sacs consignés. Hors Maison & Loisirs et Marketplace.",
};
export function campaign(): Campaign | null {
  const o = CODE_PROMO_OFFERS.find(
    (x) => x.brandSlug === "carrefour" && x.id === approved.id,
  );
  if (
    !o?.conditions ||
    !o.affiliateUrl ||
    o.starts !== approved.starts ||
    o.expires !== approved.expires ||
    o.value !== approved.value ||
    o.code !== approved.code ||
    (o.type === "code") !== !!approved.code
  )
    return null;
  const alias = getOfferAffiliateAlias(o);
  try {
    const mapping = JSON.parse(
      fs.readFileSync("functions/data/affiliate-mapping.json", "utf8"),
    );
    if (
      mapping[alias]?.url !== o.affiliateUrl ||
      new URL(
        new URL(o.affiliateUrl).searchParams.get("redir") || o.affiliateUrl,
      ).hostname !== "www.carrefour.fr"
    )
      return null;
  } catch {
    return null;
  }
  return { ...approved, href: "/go/" + alias };
}

const images: Record<string, string> = {
  "carrefour-lenovo-ideapad-slim-3-83rr00mjfr":
    "/images/articles/carrefour-lenovo-83rr00mjfr.jpg",
  "carrefour-tireuse-biere-seb-beertender-yy5963fd":
    "/images/articles/carrefour-seb-yy5963fd.jpg",
};
function cardImage(slug: string, image: string) {
  const name = image.match(/^https:\/\/media\.carrefour\.fr\/.*\/([\w-]+\.jpe?g)$/)?.[1];
  if (name && fs.existsSync("public/images/marque-carrefour/" + name)) {
    return "/images/marque-carrefour/" + name;
  }
  return images[slug] || image;
}

function euros(s = "") {
  const match = s.trim().match(/^(\d+)(?:[,.](\d{1,2}))?\s*€$/);
  return match
    ? Number(match[1]) * 100 + Number((match[2] || "").padEnd(2, "0"))
    : undefined;
}
export function card({ meta: m, content }: Article): Row {
  const tags = m.tags.map((t) => t.toLowerCase());
  const text = tags.join(" | ");
  const matches = [
    /courses|alimentaire|épicerie|surgel|chocolat|saumon/.test(text),
    /bébé|bebe|puériculture|couches/.test(text),
    isJouetsArticle(m),
    isBeauteArticle(m) || /hygiène/.test(text),
    isMaisonArticle(m) || /électroménager|tireuse/.test(text),
    /high.tech|informatique|ordinateur|smartphone|\btech\b/.test(text),
  ];
  const department =
    tags.includes("puériculture") || tags.includes("bébé")
      ? departments[1]
      : tags.includes("jouets")
        ? departments[2]
        : matches.filter(Boolean).length === 1
          ? departments[matches.indexOf(true)]
          : "Autres";
  const path = "content/" + m.slug + ".mdx";
  const kind = fs.existsSync(path)
    ? matter.read(path).data.contentType
    : undefined;
  const selection =
    ["guide", "selection"].includes(kind) ||
    ["guide", "selection"].includes(m.category);
  const table = content
    .replace(/\*/g, "")
    .split("\n")
    .filter((l) => l.startsWith("|"))
    .map((l) =>
      l
        .split("|")
        .slice(1, 3)
        .map((s) => s.trim()),
    );
  const field = (re: RegExp) => table.find(([k]) => re.test(k))?.[1] || "";
  const pay = (
    field(
      /^prix (à payer(?: affiché)?|payé en caisse|en caisse|après remise immédiate|affiché(?: Carrefour| au .*?)?|Carrefour|actuel)$/i,
    ) ||
    table.find(([k]) => k.endsWith("](/go/" + m.slug + ")"))?.[1] ||
    ""
  ).split(/,\s|\s+dans l’option/)[0];
  const product =
    kind === "product" &&
    m.category === "bon-plan" &&
    m.merchant?.toLowerCase() === "carrefour";
  const paid =
    product && euros(pay) === euros(m.price) ? euros(pay) : undefined;
  const ref = field(/^prix de référence$/i);
  const before = euros(field(/^prix barré affiché par carrefour$/i) ||
    (/prix barré affiché par Carrefour/i.test(ref) ? ref.split(", ")[0] : ""));
  const saving = euros(
    field(/^(?:économie (immédiate|pour une enceinte)|remise immédiate)$/i).split(/ \(|, /)[0],
  );
  const rate =
    paid && before && saving && before - paid === saving
      ? (100 * saving) / before
      : undefined;
  const checked =
    observed(content, true) || (paid && !m.updated ? m.date.slice(0, 10) : null);
  const perks: string[] = [],
    extras: string[] = [];
  if (
    rate ||
    field(/^prix après remise immédiate$/i) ||
    /remise immédiate/i.test(text + " " + m.title)
  )
    perks.push(benefits[0]);
  for (const [i, re, label] of [
    [
      1,
      /^(?:avantage club|cagnotte|crédit sur la carte)/i,
      "sur la carte Club",
    ],
    [3, /^bon d.achat/i, "en bon d’achat ultérieur"],
    [4, /^remboursement/i, "remboursés plus tard"],
  ] as const) {
    const value = field(re);
    if (/aucun|non confirmé|non communiqué|non cumulable sans confirmation/i.test(value)) continue;
    if (
      value ||
      (i === 1 &&
        /sur la carte|économies club|crédités sur|cagnott/i.test(m.title)) ||
      (i === 3 && /bons? d.achat/i.test(m.title)) ||
      tags.some((t) => re.test(t) || t === benefits[i].toLowerCase())
    )
      perks.push(benefits[i]);
    if (paid && euros(value)) extras.push(value + " " + label);
  }
  if (
    m.category === "code-promo" ||
    tags.includes("code promo") ||
    field(/^code promo/i)
  )
    perks.push(benefits[2]);
  if (m.category === "test-gratuit") perks.push(benefits[5]);
  const title = withoutAmount(m.title.split(/ : (?:3 achetées|le 2e)/)[0])
    .replace(/\b(?:BINGO20|MAGIE20)\b/gi, "")
    .replace(/\s+(?:avec|dès|à|de|au lieu de|revient|baisse|: commandes|: des forfaits|[-–:+])\s*$/i, "")
    .trim();
  const topic = m.title.match(
    /surgelés|chocolat|sélection Tefal|Carrefour Market/i,
  )?.[0];
  const fallback = /Carrefour Market.*chocolats/i.test(m.title)
    ? "Carrefour Market · Chocolats de Noël"
    : topic ? "Carrefour · " + topic : withoutAmount(m.imageAlt);
  return {
    slug: m.slug,
    title: title.length > 16 && !/[€%]|jusqu’à$/.test(title) ? title : fallback,
    image: cardImage(m.slug, m.image),
    alt: m.imageAlt,
    date: m.date,
    updated: m.updated,
    endDate: m.endDate,
    department,
    perks,
    selection,
    evergreen: m.evergreen,
    checked,
    until: reviewDue(checked, "Carrefour"),
    paid,
    before: rate ? before : undefined,
    rate,
    extras,
  };
}
