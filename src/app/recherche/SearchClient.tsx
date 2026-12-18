"use client";
import { OfferList } from "../components/BrandFilter";
import { useSearchParams } from "next/navigation";
import { useState, useEffect, useMemo } from "react";
import ArticleCard, { CATEGORY_CONFIG } from "../components/ArticleCard";
import SearchAlertSignup from "../components/SearchAlertSignup";
import SearchBar, { shortcuts, shop, url, useCatalog } from "./SearchBar";
import { searchArticles, interpret, amountOf } from "@/lib/article-search";
import type { Item } from "@/lib/search-catalog";
import { giftSearchLink } from "@/lib/gift-shortcuts";
import { loadAmazonOffer } from "@/lib/amazon-offer-client";
import { liveCardAsin } from "@/lib/card-offer";
import { snapshot } from "@/lib/deal-model";
import css from "./search.module.css";
import { measure } from "./measure";

const section = (a: Item) =>
  a.category === "bon-plan" && /coffret|cadeau/i.test(a.title)
    ? "Coffrets et cadeaux"
    : CATEGORY_CONFIG[a.category]?.label || a.category;
export default function SearchClient() {
  const params = useSearchParams(),
    q = params?.get("q")?.trim().slice(0, 120) || "";
  return (
    <Results key={params?.toString()} q={q} cat={params?.get("cat") || ""} />
  );
}
function Results({ q, cat }: { q: string; cat: string }) {
  const { data, error } = useCatalog(true);
  const [filters, set] = useState<Record<string, string>>({ category: cat }),
    [limit, more] = useState(18),
    [budgetPages, check] = useState(1);
  const [prices, save] = useState<Record<string, Partial<Item>>>({});
  const intent = useMemo(() => interpret(q), [q]);
  const candidates = useMemo(
    () => (data ? searchArticles(data.rows, q, true) : []),
    [data, q],
  );
  const need = !!(
    intent.min ||
    isFinite(intent.max) ||
    intent.off ||
    intent.cheap ||
    intent.terms.includes("promo") ||
    filters.min ||
    filters.max ||
    filters.off ||
    ["asc", "desc"].includes(filters.sort)
  );
  const amazon = useMemo(
    () =>
      candidates.filter(
        (a) =>
          liveCardAsin(a) &&
          (!filters.category || a.category === filters.category) &&
          (!filters.brand || a.brand === filters.brand) &&
          (!filters.merchant || a.merchant === filters.merchant),
      ),
    [candidates, filters],
  );
  const count = need ? Math.min(amazon.length, budgetPages * 18) : 0;
  useEffect(() => {
    let stop = false,
      i = 0;
    async function run() {
      while (!stop && i < count) {
        const a = amazon[i++],
          key = a.amazonAsin!;
        const o = snapshot(
          key,
          await loadAmazonOffer(key),
          Date.now(),
          a.deal?.showObservedPrice,
        );
        if (!stop)
          save((prev) => ({
            ...prev,
            [key]: {
              available: o?.available,
              amount: o?.price,
              checked: o?.checked,
              off:
                o?.price && o.before && o.before > o.price
                  ? (100 * (o.before - o.price)) / o.before
                  : undefined,
            },
          }));
      }
    }
    for (let j = 0; j < 3; j++) void run();
    return () => {
      stop = true;
    };
  }, [amazon, count]);
  const loading = amazon
    .slice(0, count)
    .some((a) => !(a.amazonAsin! in prices));
  const results = useMemo(
    () =>
      searchArticles(
        candidates.map((a) =>
          prices[a.amazonAsin || ""] ? { ...a, ...prices[a.amazonAsin!] } : a,
        ),
        q,
      ),
    [prices, candidates, q],
  );
  const related =
    !results.length && !loading && data
      ? intent.terms
          .filter((t) => !t.startsWith("sans") && t !== "promo")
          .flatMap((t) => searchArticles(data.rows, t).slice(0, 2))
          .slice(0, 3)
      : [];
  const facets = ["category", "brand", "merchant"] as const;
  const hits = results.filter((a) => {
    const p = amountOf(a);
    return (
      facets.every((k) => !filters[k] || a[k] === filters[k]) &&
      (!filters.min || (p != null && p >= Math.round(+filters.min * 100))) &&
      (!filters.max || (p != null && p <= Math.round(+filters.max * 100))) &&
      (!filters.off || Number(a.off) >= +filters.off)
    );
  });
  const end = (a: Item) =>
    a.endDate || a.campaign?.end || a.contest?.end || "9999";
  if (filters.sort)
    hits.sort((a, b) =>
      filters.sort === "new"
        ? b.date.localeCompare(a.date)
        : filters.sort === "end"
          ? end(a).localeCompare(end(b))
          : filters.sort === "asc"
            ? (amountOf(a) ?? Infinity) - (amountOf(b) ?? Infinity)
            : (amountOf(b) ?? -1) - (amountOf(a) ?? -1),
    );
  const groups = new Map<string, Item[]>();
  for (const a of hits.slice(0, limit)) {
    const key = filters.sort ? "Résultats" : section(a);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(a);
  }
  const bind = (key: string, label: string) => ({
    "aria-label": label,
    value: filters[key] || "",
    onChange: (e: { target: { value: string } }) => {
      set({ ...filters, [key]: e.target.value });
      more(18);
    },
  });
  const brand = shop(data, intent.terms.filter((t) => t !== "promo").join(" ")),
    gift = giftSearchLink(
      q.replace(/(\d+)\s*(?:e|€|euros?)\s*max(?:imum)?/i, "budget $1 euros"),
    );
  useEffect(() => {
    if (data && q && !loading)
      measure(q, results.length, false, candidates.length);
  }, [data, q, loading, results.length, candidates.length]);
  return (
    <main>
      <section className={css.hero}>
        <div>
          <h1>Que recherchez-vous aujourd’hui ?</h1>
          <SearchBar initial={q} />
          <nav className={css.chips}>
            {shortcuts.map((s) => (
              <a href={url(s)} key={s}>
                {s}
              </a>
            ))}
          </nav>
          {brand && <a href={brand[1]}>Découvrir la page {brand[0]} →</a>}
          {gift && (
            <p>
              <a href={gift}>Explorer la Fabrique à Cadeaux →</a>
            </p>
          )}
        </div>
      </section>
      <div className={css.page}>
        {error ? (
          <p role="alert">
            Catalogue indisponible. <a href="">Réessayer</a>
          </p>
        ) : q && !data ? (
          <p>Recherche en cours…</p>
        ) : (
          q && (
            <>
              <div className={css.filters}>
                {facets.map((k, i) => {
                  const label = ["Catégorie", "Marque", "Marchand"][i];
                  return (
                    <select key={k} {...bind(k, label)}>
                      <option value="">{label}</option>
                      {[...new Set(candidates.map((a) => a[k]).filter(Boolean))]
                        .sort()
                        .map((v) => (
                          <option key={v} value={v}>
                            {k === "category"
                              ? CATEGORY_CONFIG[v!]?.label || v
                              : v}
                          </option>
                        ))}
                    </select>
                  );
                })}
                {["min", "max", "off"].map((k, i) => {
                  const label = ["Min €", "Max €", "Remise min %"][i];
                  return (
                    <input
                      key={k}
                      type="number"
                      step=".01"
                      min="0"
                      placeholder={label}
                      {...bind(k, label)}
                    />
                  );
                })}
                <select {...bind("sort", "Trier")}>
                  <option value="">Pertinence</option>
                  <option value="new">Nouveautés</option>
                  <option value="end">Fin proche</option>
                  <option value="asc">Prix croissant</option>
                  <option value="desc">Prix décroissant</option>
                </select>
                <button
                  onClick={() => {
                    set({});
                    more(18);
                  }}
                >
                  Réinitialiser
                </button>
              </div>
              <p role="status">
                {hits.length} résultat{hits.length === 1 ? "" : "s"} pour « {q}{" "}
                » {loading && " · Vérification des prix Amazon…"}
              </p>
              {need && (
                <p>
                  Seuls les prix confirmés comptent pour les budgets.{" "}
                  {amazon.length > count && (
                    <button onClick={() => check(budgetPages + 1)}>
                      Vérifier plus de prix Amazon ({amazon.length - count}{" "}
                      restants)
                    </button>
                  )}
                </p>
              )}
              {!hits.length && !loading && (
                <>
                  <p>
                    {results.length
                      ? "Essayez de retirer un filtre."
                      : "Aucune correspondance exacte."}
                  </p>
                  {intent.suggestion && (
                    <a href={url(intent.suggestion)}>
                      Vouliez-vous dire « {intent.suggestion} » ?
                    </a>
                  )}
                  <p>
                    Autres pistes, sans les contraintes de la recherche,
                    éventuellement hors budget
                  </p>
                  {related.map((a, i) => (
                    <p key={i}>
                      <a href={"/article/" + a.slug}>
                        {a.productHeading?.title || a.title}
                      </a>
                    </p>
                  ))}
                  <div className={css.chips}>
                    {intent.terms
                      .filter((t) => !t.startsWith("sans"))
                      .map((t) => (
                        <a key={t} href={url(t)}>
                          {t}
                        </a>
                      ))}
                    <a
                      href={
                        intent.kind === "code-promo"
                          ? "/code-promo"
                          : intent.kind
                            ? "/categorie/" + intent.kind
                            : "/idees-cadeaux"
                      }
                    >
                      {intent.kind || "Idées cadeaux"}
                    </a>
                  </div>
                </>
              )}
              <div
                onClickCapture={(e) => {
                  if ((e.target as Element).closest('a[href^="/go/"]'))
                    measure(q, results.length, true, candidates.length);
                }}
              >
                {[...groups].map(([name, items]) => (
                  <section key={name}>
                    <h2>{name}</h2>
                    {items.every(a=>a.category==="bon-plan") ? <OfferList shown={items.map(a=>({...a,categoryLabel:"Bon Plan",categoryColor:"bon-plan"}))}/> : (<div className={css.grid}>
                      {items.map((a) => (
                        <ArticleCard key={a.slug} article={{ meta: a }} />
                      ))}
                    </div>)}
                  </section>
                ))}
              </div>
              {hits.length > limit && (
                <button className={css.more} onClick={() => more(limit + 18)}>
                  Voir plus de résultats
                </button>
              )}
              <SearchAlertSignup initialQuery={q} compact={!!hits.length} />
            </>
          )
        )}
      </div>
    </main>
  );
}
