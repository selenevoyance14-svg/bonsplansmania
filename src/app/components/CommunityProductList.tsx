"use client";

import { useDeferredValue, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Heart, Gift, Flame, Star, Search } from "lucide-react";
import {
  COMMUNITY_PRODUCTS,
  type CommunityProduct,
} from "@/lib/community-products";
import ProductReviewStat from "@/app/components/ProductReviewStat";
import styles from "./CommunityProductList.module.css";

import {
  amazonQuote,
  publicQuote,
  money,
  formatOf,
  merchant,
} from "@/lib/beauty-prices";
import {
  loadAmazonOffer,
  type LiveAmazonOffer,
} from "@/lib/amazon-offer-client";
import { parisDay } from "@/lib/deal-archive";
import { readBeautyPicks } from "@/lib/beauty-picks";
import ProductFavoriteButton from "./ProductFavoriteButton";

const ALL = "__all__";
const INITIAL_VISIBLE = 24;

type SortKey = "recent" | "ancien" | "nom" | "asc" | "desc" | "saving";
type Gender = typeof ALL | "femme" | "homme";
type ProductCategory =
  | typeof ALL
  | "parfums"
  | "maquillage"
  | "soins-visage"
  | "soins-corps"
  | "soins-cheveux"
  | "k-beauty"
  | "solaires"
  | "coffrets"
  | "box-beaute"
  | "bebe-maman";

const CATEGORIES: { key: ProductCategory; label: string }[] = [
  { key: ALL, label: "Tous les produits" },
  { key: "parfums", label: "Parfums" },
  { key: "soins-visage", label: "Soins visage" },
  { key: "soins-cheveux", label: "Soins cheveux" },
  { key: "maquillage", label: "Maquillage" },
  { key: "soins-corps", label: "Soins corps" },
  { key: "k-beauty", label: "K-Beauty" },
  { key: "solaires", label: "Solaires" },
  { key: "coffrets", label: "Coffrets" },
  { key: "box-beaute", label: "Box beauté" },
  { key: "bebe-maman", label: "Bébé & maman" },
];

const GENDERS: { key: Gender; label: string }[] = [
  { key: ALL, label: "Tous" },
  { key: "femme", label: "Femme" },
  { key: "homme", label: "Homme" },
];

function normalize(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("fr");
}

// Les coffrets et eaux de toilette de concentration différente restent sur la fiche détaillée.
function comparable(p: CommunityProduct) {
  return (p.offers || []).filter(
    (o) => !["B073VMFK2L", "B0GV19KZ92"].includes(o.amazonAsin || ""),
  );
}
const asins = [
  ...new Set(
    COMMUNITY_PRODUCTS.flatMap(
      (p) =>
        comparable(p).flatMap((o) => (o.amazonAsin ? [o.amazonAsin] : [])) ||
        [],
    ),
  ),
];
const stores = [
  ...new Set(
    COMMUNITY_PRODUCTS.flatMap((p) => comparable(p).map(merchant) || []),
  ),
].sort();
const shortcuts = [
  ["small", "Beauté à moins de 10 €", Heart],
  ["gifts", "Coffrets à moins de 30 €", Gift],
  ["sale", "Promotions de −30 % et plus", Flame],
  ["picks", "Les coups de cœur de Nathalie", Star],
] as const;
type Live = Record<string, LiveAmazonOffer | null>;

function usePrices() {
  const [live, setLive] = useState<Live>({});
  const [now, setNow] = useState(0);
  useEffect(() => {
    let stopped = false,
      busy = false;
    const tick = () => setNow(Date.now());
    async function refresh() {
      if (busy || document.hidden) return;
      busy = true;
      for (let i = 0; i < asins.length && !stopped; i += 3) {
        const batch = await Promise.all(
          asins
            .slice(i, i + 3)
            .map(async (id) => [id, await loadAmazonOffer(id)] as const),
        );
        if (!stopped) {
          tick();
          setLive((old) => ({ ...old, ...Object.fromEntries(batch) }));
        }
      }
      busy = false;
    }
    tick();
    void refresh();
    const clock = setInterval(tick, 60000),
      timer = setInterval(refresh, 300000);
    const resume = () => {
      tick();
      void refresh();
    };
    document.addEventListener("visibilitychange", resume);
    return () => {
      stopped = true;
      clearInterval(clock);
      clearInterval(timer);
      document.removeEventListener("visibilitychange", resume);
    };
  }, []);
  return { live, now };
}

function listing(
  p: CommunityProduct,
  live: Live,
  now: number,
  shop: string,
  promo: string,
) {
  const offers = comparable(p);
  const sellers = new Set(offers.map(merchant));
  const options = offers
    .filter((o) => shop === ALL || merchant(o) === shop)
    .map((o) => {
      const item = o.amazonAsin ? live[o.amazonAsin] : null;
      const q = o.amazonAsin
        ? amazonQuote(item, o.amazonAsin, now)
        : publicQuote(o, parisDay(new Date(now)));
      const size = formatOf(p, o, item?.title || undefined);
      return { o, q, size };
    });
  const priced = options.filter(
    (a) =>
      a.q &&
      (promo === ALL ||
        (a.q.before && (promo !== "30" || a.q.cents * 100 <= a.q.before * 70))),
  );
  priced.sort((a, b) => a.q!.cents - b.q!.cents);
  const best = priced[0];
  const sizes = [...new Set(options.map((a) => a.size).filter(Boolean))];
  return {
    p,
    sellers,
    q: best?.q,
    shop: best ? merchant(best.o) : shop === ALL ? "" : shop,
    size: best?.size || sizes.join(" / "),
    variant:
      best?.o.merchant === "E.Leclerc" && p.brand === "CeraVe"
        ? "Version SPF50"
        : best?.o.amazonAsin === "B07C5XYT19"
          ? "Classique sans SPF"
          : best?.o.amazonAsin === "B0DFMGBZ9Z"
            ? "Aqua Fresh Rice + B5"
            : best?.o.merchant.split(" — ")[1],
  };
}
type Row = ReturnType<typeof listing>;

function Card({ row, highlight = false }: { row: Row; highlight?: boolean }) {
  const { p, q, shop, size, sellers, variant } = row;
  const href = "/produit/" + p.slug;
  return (
    <article className={highlight ? styles.highlight : styles.card}>
      <Link href={href} prefetch={false} className={styles.photo}>
        <Image
          src={p.image}
          alt={p.imageAlt}
          width={175}
          height={175}
          sizes="160px"
        />
      </Link>
      <div className={styles.info}>
        <span className={styles.brand}>{p.brand}</span>
        <Link href={href} prefetch={false} className={styles.name}>
          {p.name}
        </Link>
        {size && !normalize(p.name).includes(normalize(size)) && (
          <span className={styles.size}>{size}</span>
        )}
        {variant && variant !== size && (
          <span className={styles.size}>{variant}</span>
        )}
        {!highlight && <p>{p.teaser}</p>}
        {q ? (
          <div className={styles.price}>
            <strong>{money(q.cents)}</strong>
            {!!q.before && (
              <>
                <del title={q.basis}>{money(q.before)}</del>
                <b>−{q.percent} %</b>
              </>
            )}
            <small>
              {shop} · {q.date}
            </small>
            {!!q.before && (
              <small>
                {q.basis} · {money(q.before - q.cents)} économisés
              </small>
            )}
          </div>
        ) : (
          <span className={styles.store}>
            {shop || [...sellers].join(" · ")}
          </span>
        )}
        {!highlight && (
          <div className={styles.rating}>
            <ProductReviewStat productSlug={p.slug} />
          </div>
        )}
        <Link
          href={
            href + (sellers.size > 1 || !q || shop !== "Amazon" ? "#prix" : "")
          }
          prefetch={false}
          className={styles.cta}
        >
          {sellers.size > 1 ? "Comparer les prix" : "Voir l’offre"}{" "}
          <ArrowRight size={16} />
        </Link>
      </div>
      {<ProductFavoriteButton productSlug={p.slug} compact />}
    </article>
  );
}

export default function CommunityProductList() {
  const { live, now } = usePrices();
  const [picks, setPicks] = useState<string[]>([]);
  useEffect(() => {
    let active = true;
    const load = () =>
      readBeautyPicks()
        .then((list) => {
          if (active) setPicks(list);
        })
        .catch(() => {
          // Garder la dernière sélection reçue, même vide, en cas de panne.
        });
    void load();
    window.addEventListener("focus", load);
    return () => {
      active = false;
      window.removeEventListener("focus", load);
    };
  }, []);
  const catalog = useMemo(
    () => COMMUNITY_PRODUCTS.map((p) => listing(p, live, now, ALL, ALL)),
    [live, now],
  );
  const counts = {
    small: catalog.filter(({ q }) => q && q.cents < 1000).length,
    gifts: catalog.filter(
      ({ q, p }) => q && q.cents < 3000 && p.category === "coffrets",
    ).length,
    sale: catalog.filter(({ p }) => listing(p, live, now, ALL, "30").q).length,
    picks: catalog.filter(({ p }) => picks.includes(p.slug)).length,
  };
  const [query, setQuery] = useState("");
  const search = normalize(useDeferredValue(query).trim());
  const [category, setCategory] = useState<ProductCategory>(ALL);
  const [gender, setGender] = useState<Gender>(ALL);
  const [brand, setBrand] = useState(ALL as string);
  const [shop, setShop] = useState(ALL as string);
  const [promo, setPromo] = useState(ALL as string);
  const [budget, setBudget] = useState(ALL as string);
  const [sort, setSort] = useState<SortKey>("recent");
  const [favorites, setFavorites] = useState(false);
  const [limit, setLimit] = useState(INITIAL_VISIBLE);
  const reset = () => {
    setQuery("");
    setCategory(ALL);
    setGender(ALL);
    setBrand(ALL);
    setShop(ALL);
    setPromo(ALL);
    setBudget(ALL);
    setSort("recent");
    setFavorites(false);
    setLimit(INITIAL_VISIBLE);
  };
  const top = useMemo(
    () =>
      COMMUNITY_PRODUCTS.map((p) => listing(p, live, now, ALL, "yes"))
        .filter((r) => r.q?.before)
        .sort(
          (a, b) =>
            b.q!.percent - a.q!.percent ||
            b.q!.before - b.q!.cents - (a.q!.before - a.q!.cents),
        )
        .slice(0, 3),
    [live, now],
  );
  const base = useMemo(
    () =>
      COMMUNITY_PRODUCTS.filter(
        (p) =>
          (!favorites || picks.includes(p.slug)) &&
          (shop === ALL || comparable(p).some((o) => merchant(o) === shop)) &&
          (!search ||
            normalize(
              [
                p.brand,
                p.name,
                p.teaser,
                p.slug,
                CATEGORIES.find((c) => c.key === p.category)?.label || "",
                ...(p.offers || []).map(merchant),
              ].join(" "),
            ).includes(search)),
      )
        .map((p) => listing(p, live, now, shop, promo))
        .filter(
          ({ q }) =>
            (promo === ALL || q?.before) &&
            (budget === ALL ||
              (q &&
                (budget === "plus"
                  ? q.cents >= 10000
                  : q.cents < Number(budget) * 100))),
        ),
    [live, now, shop, search, budget, promo, favorites, picks],
  );
  const scoped = base.filter(
    ({ p }) =>
      (category === ALL || p.category === category) &&
      (gender === ALL || p.gender === gender),
  );
  const brands = [...new Set(scoped.map(({ p }) => p.brand))].sort((a, b) =>
    a.localeCompare(b, "fr"),
  );
  const rows = scoped
    .filter(({ p }) => brand === ALL || p.brand === brand)
    .sort((a, b) => {
      if (sort === "saving")
        return (
          (b.q?.percent || 0) - (a.q?.percent || 0) ||
          (b.q?.before || 0 ? b.q!.before - b.q!.cents : 0) -
            (a.q?.before || 0 ? a.q!.before - a.q!.cents : 0)
        );
      if (sort === "asc" || sort === "desc") {
        if (!a.q || !b.q) return Number(!!b.q) - Number(!!a.q);
        return (a.q.cents - b.q.cents) * (sort === "asc" ? 1 : -1);
      }
      return (
        (sort === "nom"
          ? 0
          : (Date.parse(b.p.addedAt) - Date.parse(a.p.addedAt)) *
            (sort === "recent" ? 1 : -1)) ||
        a.p.name.localeCompare(b.p.name, "fr")
      );
    });
  const shortcut =
    budget === "10"
      ? "small"
      : budget === "30" && category === "coffrets"
        ? "gifts"
        : promo === "30"
          ? "sale"
          : favorites
            ? "picks"
            : "";
  const featured =
    !favorites &&
    !search &&
    [category, gender, brand, shop, promo, budget].every((v) => v === ALL) &&
    sort === "recent"
      ? top
      : [];
  const gridRows = rows.filter(
    (row) => !featured.some((f) => f.p.slug === row.p.slug),
  );
  function apply(key: string) {
    reset();
    if (shortcut !== key) {
      if (key === "small") setBudget("10");
      if (key === "gifts") {
        setCategory("coffrets");
        setBudget("30");
      }
      if (key === "sale") setPromo("30");
      if (key === "picks") setFavorites(true);
    }
    requestAnimationFrame(() =>
      document
        .getElementById("beauty-results")
        ?.scrollIntoView({ block: "start" }),
    );
  }
  return (
    <div className={styles.wrap}>
      <div className={styles.shortcuts}>
        {shortcuts
          .filter(([key]) => counts[key] > 0)
          .map(([key, label, Icon]) => (
            <button
              key={key}
              aria-pressed={shortcut === key}
              onClick={() => apply(key)}
            >
              <Icon size={24} />
              <span>{label}</span>
              <b>{counts[key]}</b>
            </button>
          ))}
      </div>
      {!!featured.length && (
        <section className={styles.deals}>
          <h2>Les meilleures offres beauté du moment</h2>
          <div>
            {featured.map((r) => (
              <Card key={r.p.slug} row={r} highlight />
            ))}
          </div>
        </section>
      )}
      <section id="beauty-results" className={styles.results}>
        <h2>Explorer par univers</h2>
        <div className={styles.chips}>
          {CATEGORIES.map(({ key, label }) => {
            const count =
              key === ALL
                ? base.length
                : base.filter(({ p }) => p.category === key).length;
            if (!count && key !== ALL) return null;
            return (
              <button
                key={key}
                aria-pressed={key === category}
                onClick={() => {
                  setCategory(key);
                  setGender(ALL);
                  setBrand(ALL);
                  setLimit(INITIAL_VISIBLE);
                }}
              >
                {label} <small>{count}</small>
              </button>
            );
          })}
        </div>
        <div
          className={styles.toolbar}
          onChange={() => setLimit(INITIAL_VISIBLE)}
        >
          <label>
            <span>
              <Search size={14} /> Recherche
            </span>
            <input
              id="product-search"
              type="search"
              value={query}
              placeholder="Marque, soin, parfum…"
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <label>
            Marque
            <select
              id="brand-filter"
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
            >
              <option value={ALL}>Toutes</option>
              {brand !== ALL && !brands.includes(brand) && (
                <option>{brand}</option>
              )}
              {brands.map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
          <label>
            Marchand
            <select value={shop} onChange={(e) => setShop(e.target.value)}>
              <option value={ALL}>Tous</option>
              {stores.map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
          <label>
            Budget
            <select value={budget} onChange={(e) => setBudget(e.target.value)}>
              <option value={ALL}>Tous les prix</option>
              {[10, 20, 30, 50, 100].map((n) => (
                <option key={n} value={n}>
                  Moins de {n} €
                </option>
              ))}
              <option value="plus">100 € et plus</option>
            </select>
          </label>
          <label>
            Promotions
            <select value={promo} onChange={(e) => setPromo(e.target.value)}>
              <option value={ALL}>Toutes les offres</option>
              <option value="yes">En promotion</option>
              <option value="30">−30 % et plus</option>
            </select>
          </label>
          <label>
            Trier
            <select
              id="sort-filter"
              value={sort}
              onChange={(e) => setSort(e.target.value as SortKey)}
            >
              <option value="recent">Nouveautés</option>
              <option value="ancien">Plus anciens</option>
              <option value="nom">Nom A–Z</option>
              <option value="saving">Meilleures réductions</option>
              <option value="asc">Prix croissant</option>
              <option value="desc">Prix décroissant</option>
            </select>
          </label>
        </div>
        <div className={styles.actions}>
          {(category === ALL || category === "parfums") &&
            GENDERS.map(({ key, label }) => (
              <button
                key={key}
                aria-pressed={gender === key}
                onClick={() => {
                  setGender(key);
                  setBrand(ALL);
                  setLimit(INITIAL_VISIBLE);
                }}
              >
                {label} (
                {
                  base.filter(
                    ({ p }) =>
                      (category === ALL || category === p.category) &&
                      (key === ALL || key === p.gender),
                  ).length
                }
                )
              </button>
            ))}
          <button onClick={reset}>Tout réinitialiser</button>
        </div>
        <div className={styles.total}>
          <h2>
            {favorites
              ? "Les coups de cœur de Nathalie"
              : "Les fiches produits"}
          </h2>
          <span aria-live="polite">
            {rows.length} résultat{rows.length > 1 ? "s" : ""}
          </span>
        </div>
        <div className={styles.grid}>
          {gridRows.slice(0, limit).map((r) => (
            <Card key={r.p.slug} row={r} />
          ))}
        </div>
        {!rows.length && (
          <div className={styles.empty}>
            {Object.keys(live).length < asins.length
              ? "Actualisation des prix…"
              : shortcut === "gifts"
                ? "Aucun coffret à moins de 30 € avec un prix vérifié pour le moment."
                : "Aucun produit ne correspond à ces critères."}{" "}
            <button
              onClick={() => {
                reset();
                if (shortcut === "gifts") setCategory("coffrets");
              }}
            >
              {shortcut === "gifts"
                ? "Tous les coffrets"
                : "Voir tous les produits"}
            </button>
          </div>
        )}
        {gridRows.length > limit && (
          <button
            className={styles.more}
            onClick={() => setLimit((v) => v + INITIAL_VISIBLE)}
          >
            Afficher {Math.min(INITIAL_VISIBLE, gridRows.length - limit)}{" "}
            produits supplémentaires
          </button>
        )}
      </section>
      <p className={styles.foot}>
        Prix hors livraison. Les offres Amazon sont actualisées automatiquement.
        Les autres prix publics sont affichés pendant sept jours après
        vérification. Pour plusieurs formats, le prix correspond à la variante
        indiquée. Certains liens sont affiliés.
      </p>
    </div>
  );
}
