"use client";
import { useEffect, useId, useState, useMemo } from "react";
import { Search } from "lucide-react";
import type { Catalog, Item } from "@/lib/search-catalog";
import {
  amountOf,
  normalizeSearchText as norm,
  searchArticles,
  active,
} from "@/lib/article-search";
import { reviewDue } from "@/lib/gift-freshness";
import { money } from "@/lib/deal-model";
import css from "./search.module.css";
let pending: Promise<Catalog> | undefined;
export function useCatalog(load: boolean) {
  const [data, set] = useState<Catalog>(),
    [error, fail] = useState(false);
  useEffect(() => {
    if (load && !data) {
      pending ??= fetch("/search-index.json", {
        referrerPolicy: "no-referrer",
      }).then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      });
      pending
        .then((c) =>
          set({
            ...c,
            rows: c.rows.map((a) =>
              a.checked && reviewDue(a.checked, a.merchant || "") < Date.now()
                ? { ...a, price: undefined, checked: undefined, off: undefined }
                : a,
            ),
          }),
        )
        .catch(() => {
          pending = undefined;
          fail(true);
        });
    }
  }, [load, data]);
  return { data, error };
}
export const url = (q: string) => "/recherche?q=" + encodeURIComponent(q);
export const shortcuts = [
  "Carrefour",
  "Prozis",
  "Box beauté",
  "Tests gratuits",
  "Concours",
  "Cadeaux à moins de 20 €",
  "Codes promo",
];
export function shop(data: Catalog | undefined, q: string) {
  const key = norm(q).replace(/ /g, "");
  return Object.entries(data?.shops || {}).find(
    ([s]) => key && norm(s).replace(/ /g, "").startsWith(key),
  );
}
export default function SearchBar({
  initial = "",
  hero = false,
  placeholder = "Rechercher un produit, une marque, un cadeau…",
}) {
  const [q, set] = useState(initial),
    [open, show] = useState(false),
    [pos, move] = useState(-1),
    id = useId();
  const { data } = useCatalog(open && q.trim().length >= 2);
  const options = useMemo(() => {
    const items: { label: string; href: string; a?: Item }[] = [];
    if (!data || !open || q.trim().length < 2) return items;
    const brand = shop(data, q),
      key = brand?.[0] || q;
    if (brand) items.push({ label: "Découvrir " + key, href: brand[1] });
    const hits = searchArticles(data.rows, key);
    if (brand)
      for (const [cat, label] of [
        ["code-promo", "Codes promo"],
        ["bon-plan", "Bons plans"],
        ["comparatif", "Comparatifs"],
        ["test-avis", "Avis"],
      ])
        if (hits.some((a) => a.category === cat))
          items.push({
            label: label + " " + key,
            href: url(key) + "&cat=" + cat,
          });
    const products = hits.length
      ? hits
      : data.rows.filter(
          (a) => active(a) && (" " + norm(a.title)).includes(" " + norm(q)),
        );
    for (const a of products.slice(0, 6 - items.length))
      items.push({
        label: a.productHeading?.title || a.title,
        href: "/article/" + a.slug,
        a,
      });
    return [
      ...items,
      {
        label: "Voir tous les résultats →",
        href: url(brand && norm(key).startsWith(norm(q)) ? key : q),
      },
    ];
  }, [open, q, data]);
  return (
    <div
      className={css.wrap}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
          show(false);
          move(-1);
        }
      }}
    >
      <form
        method="get"
        role="search"
        action="/recherche"
        className={hero ? "bpm-hero-search" : css.form}
      >
        <input
          type="search"
          role="combobox"
          name="q"
          maxLength={120}
          aria-label="Rechercher sur Bons Plans Mania"
          aria-autocomplete="list"
          aria-expanded={!!options.length}
          aria-controls={id}
          aria-activedescendant={options[pos] ? id + pos : undefined}
          autoComplete="off"
          placeholder={placeholder}
          value={q}
          onFocus={() => show(true)}
          onChange={(e) => {
            set(e.target.value);
            move(-1);
            show(true);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              show(false);
              move(-1);
            }
            if (!options.length) return;
            if (["ArrowDown", "ArrowUp"].includes(e.key)) {
              e.preventDefault();
              const n =
                (pos +
                  (e.key === "ArrowDown" ? 1 : pos < 0 ? 0 : -1) +
                  options.length) %
                options.length;
              move(n);
              document
                .getElementById(id + n)
                ?.scrollIntoView({ block: "nearest" });
            }
            if (e.key === "Enter" && options[pos]) {
              e.preventDefault();
              location.assign(options[pos].href);
            }
          }}
        />
        <button aria-label="Rechercher">
          <Search size={19} />
          <span> Chercher</span>
        </button>
      </form>
      {!!options.length && (
        <div id={id} role="listbox" className={css.list}>
          {options.map(({ label, href, a }, i) => (
            <a
              key={href}
              tabIndex={-1}
              role="option"
              aria-selected={pos === i}
              id={id + i}
              href={href}
            >
              {a?.image && <img alt="" width="42" height="42" src={a.image} />}
              <span>
                {label}
                {a && (
                  <small>
                    {[
                      a.merchant,
                      a.category.replaceAll("-", " "),
                      amountOf(a) ? money(amountOf(a)!) : "",
                      a.off ? "−" + Math.floor(a.off) + " %" : "",
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </small>
                )}
              </span>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
