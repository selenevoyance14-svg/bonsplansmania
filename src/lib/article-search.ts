import { offerHasEnded } from "./deal-archive";
import { corrections, synonyms, vocabulary } from "./search-dictionary";

export interface SearchableArticle {
  slug: string;
  title: string;
  description: string;
  category: string;
  tags: string[];
  price?: string;
  expired?: boolean;
}

export function normalizeSearchText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/œ/g, "oe")
    .replace(/æ/g, "ae")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

export type Entry = SearchableArticle & {
  archiveOnly?: boolean;
  endDate?: string;
  merchant?: string;
  brand?: string;
  multipleOffers?: boolean;
  amazonAsin?: string;
  amount?: number;
  off?: number;
  available?: boolean;
  checked?: string;
  contest?: { closed: boolean; modes: number[]; end?: string };
  campaign?: { closed: boolean; c: number[]; end?: string };
};
const fold = (s: string) =>
  synonyms
    .reduce(
      (v, [pattern, to]) => v.replace(pattern, to),
      normalizeSearchText(s),
    )
    .replace(/\b([a-z]{3,})s\b/g, (w, t) =>
      /^(prozis|avis|concours|boss|adidas|clarins|philips|sans|prix|levis|plus)$/.test(
        w,
      )
        ? w
        : t,
    );
const cents = (s: string) => Math.round(Number(s.replace(",", ".")) * 100);
export function interpret(input: string) {
  let q = input.toLowerCase().replace(/\s+/g, " ").trim(),
    min = 0,
    max = Infinity,
    strict = false,
    off = 0;
  q = q
    .replace(
      /\b(?:entre |de )?(\d+(?:[.,]\d{1,2})?)\s*(?:€|euros?)?\s*(?:et|à|a|-)\s*(\d+(?:[.,]\d{1,2})?)\s*(?:€|euros?\b|e\b)/,
      (_, a, b) => {
        min = cents(a);
        max = cents(b);
        return " ";
      },
    )
    .replace(
      /\b(moins de|plus de|sous(?: les)?|jusqu['’ ][aà]|budget(?: de)?|max(?:imum)?)?\s*\b(\d+(?:[.,]\d{1,2})?)\s*(?:€|euros?\b|e\b)(?:\s*max(?:imum)?)?/,
      (_, k, v) => {
        if (k === "plus de") min = cents(v) + 1;
        else {
          strict = /moins|sous/.test(k);
          max = cents(v);
        }
        return " ";
      },
    )
    .replace(
      /(?:une )?(?:réduction |remise )?(supérieure? à |de |plus de )?(\d+)\s*%/,
      (_, k, v) => {
        off = +v + (/sup|plus/.test(k) ? 0.00001 : 0);
        return " ";
      },
    );
  const age = q.match(/\b(\d+)\s*ans?\b/)?.[1];
  q = q.replace(/\b\d+\s*ans?\b/, " ");
  const corrected = normalizeSearchText(q)
    .split(" ")
    .map((w) => (Object.hasOwn(corrections, w) ? corrections[w] : w))
    .join(" ");
  let text = fold(corrected)
    .replace(
      /\b(?:je|veux|cherche|recherche|souhaite|trouver|acheter|ma|mon|un|une|de|du|des|le|la|les|a|l|d|au|aux|en|sur|pour|et|avec|produit|nouveau|nouvelle|nouveaux|gratuitement)\b/g,
      " ",
    )
    .replace(/\bpas chere?\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const kind = /\bconcours\b/.test(text)
    ? "concours"
    : /\btest\b/.test(text)
      ? "test-gratuit"
      : /\bcode promo\b/.test(text)
        ? "code-promo"
        : undefined;
  if (kind) text = text.replace(/\b(?:concours|test|code promo)\b/g, " ");
  const terms = text.split(" ").filter(Boolean);
  const suggestion = terms.find(
    (t) =>
      /^[a-z]{5,}$/.test(t) && !vocabulary.some((v) => v.toLowerCase() === t),
  );
  const near =
    suggestion && vocabulary.find((v) => oneEdit(suggestion, v.toLowerCase()));
  return {
    age,
    terms,
    kind,
    min,
    max,
    strict,
    off,
    cheap: /pas ch[eè]re?s?/.test(q),
    suggestion: near && input.replace(new RegExp(suggestion!, "i"), near),
  };
}
function oneEdit(a: string, b: string) {
  if (a.length > b.length) return oneEdit(b, a);
  if (b.length - a.length > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return a.slice(i + Number(a.length === b.length)) === b.slice(i + 1);
}
export function amountOf(a: Entry) {
  if (
    /\b(cagnotte|remboursement|avec le code|avec la carte|bon d achat)\b/.test(
      normalizeSearchText(a.title),
    ) ||
    a.multipleOffers ||
    ![
      "bon-plan",
      "bon-plan-beaute",
      "box-beaute",
      "calendrier",
      "calendrier-avent",
    ].includes(a.category)
  )
    return;
  if (a.amount != null || a.amazonAsin) return a.amount;
  const m = a.price
    ?.replace(/\s/g, " ")
    .match(/^(\d[\d ]*(?:[.,]\d{1,2})?) *€(?: au lieu de .*| \(-?\d+%\))?$/);
  return m ? cents(m[1].replace(/ /g, "")) : undefined;
}
export function active(a: Entry) {
  return (
    !a.expired &&
    !a.archiveOnly &&
    !a.contest?.closed &&
    !a.campaign?.closed &&
    a.available !== false &&
    ![a.endDate, a.contest?.end, a.campaign?.end].some((d) => offerHasEnded(d))
  );
}
const index = new WeakMap<
  Entry,
  { title: string; all: string; body: string }
>();
function fields(a: Entry) {
  let entry = index.get(a);
  if (!entry) {
    const title = fold(a.title),
      body = fold(a.title + " " + a.description);
    entry = {
      title,
      body,
      all:
        " " +
        [
          body,
          fold(
            [a.category, ...a.tags, a.brand, a.merchant, a.amazonAsin].join(
              " ",
            ),
          ),
        ].join(" ") +
        " ",
    };
    index.set(a, entry);
  }
  return entry;
}
export function searchArticles<T extends Entry>(
  articles: T[],
  query: string,
  ignorePrice = false,
) {
  const { age, terms, kind, min, max, strict, off, cheap } = interpret(query);
  const priced = min > 0 || max < Infinity;
  if (!age && !terms.length && !kind && !priced && !off) return [];
  const scored: { a: T; score: number }[] = [];
  for (const a of articles) {
    if (!active(a) || (kind && kind !== a.category)) continue;
    const p = amountOf(a);
    if (
      !ignorePrice &&
      ((priced && (p == null || p < min || p > max || (strict && p === max))) ||
        (a.off || 0) < off)
    )
      continue;
    const { title, body, all } = fields(a);
    if (
      age &&
      !new RegExp("\\b" + age + " ans?\\b").test(
        body + " " + normalizeSearchText(a.tags.join(" ")),
      )
    )
      continue;
    let score = 0;
    const ok = terms.every((t) => {
      if (t === "sansachat" && a.contest?.modes.includes(1)) return false;
      if (t === "sansachat" && a.contest) return a.contest.modes.includes(0);
      if (t === "sansreseaux" && (a.contest || a.campaign))
        return !!(a.contest?.modes.includes(2) || a.campaign?.c.includes(0));
      if (
        t === "sansabonnement" &&
        /\b(abonnement obligatoire|avec abonnement)\b/.test(body)
      )
        return false;
      if (t.startsWith("sans")) return body.split(" ").includes(t);
      if (t === "promo")
        return ignorePrice || !!a.off || a.category === "code-promo";
      if (t === "cadeau" && (terms.length > 1 || priced))
        return !!p || !!a.amazonAsin || all.includes(" cadeau ");
      if (t === "jouet" && /\b(jeu|poupee|lego|peluche)\b/.test(all))
        return true;
      if (all.includes(" " + t + " ")) {
        score += (" " + title + " ").includes(" " + t + " ") ? 10 : 3;
        return true;
      }
      if (
        (t === "enfant" && /\b(fille|garcon|jouet|kid)\b/.test(all)) ||
        (t === "portable" && all.includes(" telephone "))
      )
        return true;
      return false;
    });
    if (ok)
      scored.push({
        a,
        score:
          score +
          (terms.length &&
          [title, fold(a.brand || ""), fold(a.merchant || "")].includes(
            terms.join(" "),
          )
            ? 30
            : 0) +
          (a.checked ? 2 : 0) +
          (a.available ? 1 : 0) +
          (a.off ? 1 : 0),
      });
  }
  return scored
    .sort((x, y) =>
      cheap
        ? (amountOf(x.a) ?? Infinity) - (amountOf(y.a) ?? Infinity)
        : y.score - x.score ||
          (y.a.checked || "").localeCompare(x.a.checked || ""),
    )
    .map((x) => x.a);
}
