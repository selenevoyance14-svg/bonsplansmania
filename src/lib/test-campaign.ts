export const univ = [
    "Beauté et cosmétiques",
    "Bébé et puériculture",
    "Maison et entretien",
    "Alimentation",
    "High-tech",
    "Jouets et famille",
    "Animaux",
    "Santé et bien-être",
    "Autres",
  ],
  conditions = [
    "Sans réseaux sociaux obligatoires",
    "Avis uniquement",
    "Questionnaire",
    "Photo demandée",
    "Vidéo demandée",
    "Instagram obligatoire",
    "TikTok obligatoire",
    "Sans achat préalable",
    "Achat préalable avec remboursement",
  ];
import curated from "./test-campaigns.json";
import type { ArticleMeta } from "./articles";
import { validOfferEnd } from "./deal-archive";

export type Campaign = {
  slug: string;
  image: string;
  alt: string;
  date: string;
  end?: string;
  selection?: string;
  closed: boolean;
  b: string;
  p: string;
  n: string;
  u: number;
  c: number[];
  t: string;
  q?: number;
  rank?: number;
  r?: string;
  w?: string;
  kind: string;
  value?: string;
  registration?: string;
};
const platforms: Record<string, string> = {
  "trustt.io": "Trustt",
  "testerdesproduits.fr": "Tester des Produits",
  "consobaby.com": "ConsoBaby",
  "magicmaman.com": "Mam’Advisor",
  "tryandreview.com": "Try and Review",
  "opinagora.com": "Opinagora",
  "enjoyfamily.fr": "Enjoy Family",
  "sampleo.com": "Sampleo",
  "trnd.com": "TRND",
};
export function campaignFor(
  m: ArticleMeta,
  content: string,
  fields: Partial<Campaign> = {},
): Campaign {
  const { slug, image, title, date, description, tags } = m;
  const preset: Partial<Campaign> =
    (curated as Record<string, Partial<Campaign>>)[slug] || {};
  const source =
    m.affiliateUrl || content.match(/https?:\/\/[^/ "]+/)?.[0] || "";
  const p =
    Object.entries(platforms).find(([host]) => source.includes(host))?.[1] ||
    "";
  const selection =
    fields.selection ||
    ((p === "Tester des Produits" || /woodwick/.test(slug)) &&
    /sélection (?:prévue )?le/i.test(title + " " + description + " " + content)
      ? m.endDate
      : undefined);
  const end =
    fields.end ??
    preset.end ??
    (selection === m.endDate ? undefined : m.endDate);
  const sample = /echantillon/.test(slug);
  const b =
    tags.find((t) => t.startsWith("organisateur:"))?.split(":")[1] ||
    [
      "La Nouvelle Peau",
      "Boiron",
      "Cattier",
      "Peggy Sage",
      "My Spouty",
      "Dove",
      "Pampers",
      "WoodWick",
      "Bose",
      "L’Occitane",
    ].find((v) => title.toLowerCase().includes(v.toLowerCase())) ||
    "";
  const u = /boiron|aboca/i.test(slug)
    ? 7
    : /cattier|peggy-sage|dove|nouvelle-peau|beauté|cosmétique/i.test(
          slug + title,
        )
      ? 0
      : /bébé|spouty|pampers|puériculture/i.test(title)
        ? 1
        : /chocolat/i.test(title)
          ? 3
          : /jouet|enfant/i.test(title)
            ? 5
            : /chat\b|chien\b/i.test(title)
              ? 6
              : /casque|smartphone/i.test(title)
                ? 4
                : /maison|bougie/i.test(title)
                  ? 2
                  : 8;
  const c: number[] = [];
  if (
    /ne pas publier de communication|sans (?:publication sur les )?réseaux sociaux/i.test(
      content,
    )
  )
    c.push(0);
  if (/questionnaire/i.test(description + " " + content)) c.push(2);
  if (
    /photo (?:du produit|demandée|obligatoire)|avec photo|une photo pour|photo et avis/i.test(
      content + " " + description,
    )
  )
    c.push(3);
  if (
    /instagram obligatoire|compte instagram public (?:requis|obligatoire)/i.test(
      content,
    )
  )
    c.push(5);
  const q =
    Number(
      title.match(
        /(\d+) (?:places|testeurs|personnes|participants|créateurs)/i,
      )?.[1],
    ) || undefined;
  const n = title
    .replace(/, sélection le .*$/i, "")
    .replace(/^test(?: produit| gratuit)?\b\s*[:–-]?\s*/i, "")
    .replace(/[, ]+jusqu.au \d.*$|, candidature avant .*$/i, "")
    .replace(/\s*:\s*\d+ places pour (?:le |la |les )?/i, " – ");
  return {
    slug,
    image,
    date,
    alt: m.imageAlt || n,
    b,
    p,
    u,
    c,
    q,
    n,
    t: description,
    kind: sample
      ? "Échantillon"
      : slug.includes("purina-one-protein")
        ? "Tirage au sort"
        : /concours/i.test(title)
          ? "Concours"
          : /rembours/i.test(title)
            ? "Remboursement"
            : "Test produit",
    ...preset,
    ...fields,
    selection,
    end: validOfferEnd(end) ? end : undefined,
    closed: !!(m.expired || m.archiveOnly),
  };
}
