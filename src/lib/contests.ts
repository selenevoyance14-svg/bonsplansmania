import details from "./contest-details.json";
import type { ArticleMeta } from "./articles";
import { validOfferEnd } from "./deal-archive";
export const gifts =
  "Voyages et séjours|Argent et cartes cadeaux|High-tech|Beauté et parfums|Maison et électroménager|Jouets et enfants|Bébé et puériculture|Mode et accessoires|Alimentaire|Automobile|Parcs et loisirs|Sport|Animaux".split(
    "|",
  );
export const modes =
  "Sans obligation d’achat|Achat obligatoire|Sans réseaux sociaux|Formulaire simple|Quiz et questions|Instant gagnant|Tirage au sort|Jeu créatif|Participation quotidienne|Instagram|Facebook|TikTok|En magasin".split(
    "|",
  );
export type Contest = {
  slug: string;
  image: string;
  alt: string;
  date: string;
  end?: string;
  closed: boolean;
  org: string;
  name: string;
  sub?: string;
  conditions: string;
  types: number[];
  modes: number[];
  frequency?: string;
  winners?: string;
  cents?: number;
  rank?: number;
  replay?: boolean;
  local?: boolean;
  advent?: boolean;
};
export const cleanContestTitle = (title: string) =>
  title.replace(/(jusqu[’']au \d+ \p{L}+(?: \d{4})?)\s*[—–-]\s*\1$/iu, "$1");
export function contestFor(
  m: ArticleMeta,
  content: string,
  fields: Partial<Contest> = {},
  purchase?: boolean,
): Contest {
  const { slug, tags, title, description, date, imageAlt } = m;
  const preset = (details as Record<string, Partial<Contest>>)[slug] || {};
  const org =
    tags.find((t) => t.startsWith("organisateur:"))?.slice(13) ||
    m.merchant ||
    "";
  const text = [title, description, ...tags].join(" ");
  const s = text + " " + content.replaceAll("*", "");
  const types = [
    /voyage|séjour|vacances|week-end|hôtel/i,
    /cartes? cadeaux?|chèque|argent|virement|bons? d.achat/i,
    /smartphone|iphone|tablette|console|ps5|casque|high-tech|ordinateur/i,
    /beauté|cosmétique|parfum|maquillage|soins? visage/i,
    /cuisine|jardin|aspirateur|robot|électroménager|décoration/i,
    /jouet|lego|peluche|enfant|poupée/i,
    /bébé|poussette|puériculture/i,
    /mode\b|bijou|vêtement|montre|chaussure|sac à main/i,
    /chocolat|gourmand|alimentaire|gastronom|fromage|épicerie/i,
    /voiture|automobile|auto\b/i,
    /\bparcs?\b|spectacle|cinéma|concert|loisirs|futuroscope|disneyland/i,
    /sport|vélo|football|rugby|padel|ski\b/i,
    /\bchiens?\b|\bchats?\b|animaux|croquettes/i,
  ].flatMap((r, i) => (r.test(text) ? [i] : []));
  const free =
    /sans (?:obligation d[’']|aucun )?achat|aucun achat (?:n.est )?(?:requis|obligatoire|nécessaire)/i.test(
      s,
    );
  const buy = purchase === true || (!free && !/milwaukee|dolce-gusto/.test(slug) && /achat obligatoire|avec obligation d.achat|ticket de caisse obligatoire/i.test(s.replace(/achat obligatoire\s*\|\s*non/gi,'')));
  const rules = [
    free && !buy,
    buy,
    /sans réseaux sociaux|aucun réseau social requis/i.test(s),
    /formulaire simple/i.test(text),
    /quiz|questionnaire|répondre (?:à|aux)/i.test(text),
    /instant[s -]+gagnant|mecanisme:instant/i.test(text),
    /tirage[s -]+au sort|mecanisme:draw/i.test(text),
    /concours photo|jeu créatif|concours de dessin/i.test(text),
    fields.replay === true || preset.replay === true,
    /instagram/i.test(text),
    /facebook/i.test(text),
    /tiktok/i.test(text),
    /participation en magasin/i.test(text),
  ];
  const local = slug.includes("billets-discount-calendrier-avent");
  const end =
    fields.end ??
    (preset.end?.startsWith(m.endDate || "!") ? preset.end : m.endDate);
  const name =
    title
      .replace(/^(?:jeu )?concours\s+|^gagnez (?:la |le |une? )?/i, "")
      .replace(
        /[, ]+(?:avant le|jusqu.au|du) \d{1,2}(?:er)? [a-zéû]+(?: 20\d\d)?.*$/i,
        "",
      ) || title;
  const winners = description.match(/\b(?:\d{1,3}[  ])?\d+ gagnants?\b/i)?.[0];
  return {
    org,
    name,
    conditions: description,
    types,
    modes: rules.flatMap((ok, i) => (ok ? [i] : [])),
    winners,
    advent: /calendrier.*avent/i.test(title),
    local,
    ...preset,
    ...fields,
    slug,
    date,
    image:
      preset.rank === 1
        ? "/images/articles/maxi-parc-asterix-noel-2026.jpg"
        : m.image,
    alt:
      preset.rank === 1
        ? "Parc Astérix aux couleurs de Noël"
        : imageAlt || name,
    end: validOfferEnd(end) ? end : undefined,
    closed: !!(m.expired || m.archiveOnly),
  };
}
