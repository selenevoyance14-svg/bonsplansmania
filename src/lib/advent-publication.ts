import fs from "node:fs";
import matter from "gray-matter";
import { getAllArticles } from "./articles";
import {
  keyFor,
  paris,
  states,
  worlds,
  type Entry,
  type Model,
  type Sale,
} from "./advent-season";
type Publication = Model & { offers: Sale[] };
const validDate = (s?: string) =>
  !!s &&
  /^\d{4}-\d\d-\d\d$/.test(s) &&
  Number.isFinite(Date.parse(s)) &&
  new Date(s).toISOString().startsWith(s);
export function readSeason(
  x: Publication,
  slug: string,
  year: number,
  day: string,
  links: Record<string, { url: string }>,
  main: string,
  asin?: string,
  end?: string,
): Entry[] {
  if (
    !x ||
    x.year !== year ||
    !worlds.includes(x.world) ||
    !["Enfant", "Ado", "Adulte", "Autre destinataire"].includes(x.who) ||
    ![x.brand, x.ref, x.name, x.label, x.variant].every(
      (s) => typeof s === "string" && s.trim(),
    ) ||
    !Array.isArray(x.offers)
  )
    return [];
  const key = keyFor(x);
  return x.offers.flatMap((o) => {
    if (
      !o?.id ||
      !o.seller ||
      o.variantVerified !== true ||
      (o.plan && (!o.planEnd || !o.plan.cancel)) ||
      !validDate(o.checked) ||
      !o.checked!.startsWith(String(year)) ||
      o.checked! > day ||
      !validDate(o.until) ||
      !states.includes(o.state) ||
      [o.saleEnd, o.codeEnd, o.freeEnd, o.planEnd, o.plan?.cancel].some(
        (d) => d != null && !validDate(d),
      )
    )
      return [];
    const alias = o.alias || main,
      target = links[alias]?.url;
    const amazon = o.asin || (alias === main ? asin : undefined);
    if (
      !target ||
      !/^https?:\/\//.test(target) ||
      !/^[-a-z0-9]+$/.test(alias) ||
      !o.source ||
      !validTarget(target, o.source) ||
      (/amazon/i.test(o.seller + target) && !amazon) ||
      (amazon && (!/^[A-Z0-9]{10}$/.test(amazon) || !target.includes(amazon)))
    )
      return [];
    const { offers, ...product } = x;
    if (offers.filter((a) => a.id === o.id).length !== 1) return [];
    return [
      {
        ...product,
        ...o,
        source: undefined,
        alias,
        asin: amazon,
        key,
        uid: key + "/" + o.id,
        verified: true,
        slug,
        saleEnd: [end, o.saleEnd].filter(Boolean).sort()[0],
      },
    ];
  });
}
function validTarget(target: string, source: string) {
  try {
    const u = new URL(target),
      expected = new URL(source);
    if (expected.protocol !== "https:") return false;
    return [
      u.href,
      ...["ued", "redir", "url", "lp"].map((k) => u.searchParams.get(k)),
    ].some((v) => {
      if (!v) return false;
      const dest = new URL(v);
      return (
        expected.origin === dest.origin &&
        expected.pathname === dest.pathname &&
        [...expected.searchParams].every(
          ([k, val]) => dest.searchParams.get(k) === val,
        )
      );
    });
  } catch {
    return false;
  }
}
export function season(year: number) {
  const day = paris(Date.now());
  const links = JSON.parse(
    fs.readFileSync("functions/data/affiliate-mapping.json", "utf8"),
  );
  const entries = new Map<string, Entry>();
  for (const { meta: m } of getAllArticles()) {
    if (
      m.category !== "calendrier-avent" || m.adventYear !== year ||
      m.archiveOnly ||
      m.date.slice(0, 10) > day
    )
      continue;
    const { data } = matter.read("content/" + m.slug + ".mdx");
    if (data.draft || data.expired || data.published !== true) continue;
    for (const e of readSeason(
      data.advent?.useCover === true && !data.advent.photo
        ? { ...data.advent, photo: data.image }
        : data.advent,
      m.slug,
      year,
      day,
      links,
      m.affiliateAlias || m.slug,
      m.amazonAsin,
      m.endDate,
    )) {
      const old = entries.get(e.uid);
      if (!old || old.checked! < e.checked!) entries.set(e.uid, e);
    }
  }
  return [...entries.values()];
}
