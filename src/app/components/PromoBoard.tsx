"use client";
import { useEffect, useState } from "react";
import {
  Heart,
  Search,
  Copy,
  Check,
  ArrowRight,
  RotateCcw,
  ShoppingBag,
  SlidersHorizontal,
  TicketPercent,
} from "lucide-react";
import { isCodePromoOfferActive } from "@/lib/code-promo-status";
import {
  clean,
  day,
  discount,
  distance,
  estimate,
  euros,
  kind,
  route,
  size,
  status,
  update,
  type Deal,
  type Updates,
} from "@/lib/promo-rules";
import { measurementAllowed } from "@/lib/gift-metrics";
import { allowed } from "../recherche/measure";
import "./tests18.css";
import "./promos.css";
import carrefour from "./promo-icons/carrefour.webp";
import beaba from "./promo-icons/beaba.png";
const logos: Record<string, string> = {
  carrefour: carrefour.src,
  beaba: beaba.src,
};

const store = "bpm.promo.favorites.v1";
function read() {
  try {
    const a = JSON.parse(localStorage.getItem(store) || "[]");
    return Array.isArray(a) ? a.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}
function track(d: Deal, event: string) {
  try {
    if (measurementAllowed())
      allowed(window as Parameters<typeof allowed>[0], () => {
        if (measurementAllowed())
          void fetch("/api/promo", {
            method: "POST",
            keepalive: true,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ key: d.key, event, consent: true }),
          }).catch(() => {});
      });
  } catch {
    /* Le consentement ne doit jamais bloquer la navigation. */
  }
}
const format = (s: string) =>
  day(s).split("-").reverse().join("/") +
  (s.includes("T")
    ? " à " +
      new Date(s).toLocaleTimeString("fr-FR", {
        timeZone: "Europe/Paris",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "");
export function PromoCard({
  d,
  now,
  cents,
  fav,
  toggle,
  featured = false,
}: {
  d: Deal;
  now: Date;
  cents: number;
  fav: boolean;
  toggle: () => void;
  featured?: boolean;
}) {
  const [copied, setCopy] = useState(false),
    [note, setNote] = useState(""),
    [broken, setBroken] = useState(false);
  const result = estimate(d, cents);
  const logo = d.logo?.startsWith("/images/") ? d.logo : logos[d.brandSlug];
  const tag = kind(d),
    state = status(d, now);
  async function copy() {
    try {
      await navigator.clipboard.writeText(d.code!);
      setCopy(true);
      setTimeout(() => setCopy(false), 2400);
      track(d, "copy");
    } catch {
      setNote("Copie indisponible. Sélectionnez le code affiché.");
    }
  }
  async function report(event: string) {
    setNote("Envoi…");
    try {
      const res = await fetch("/api/promo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: d.key, event }),
      });
      setNote(
        res.ok
          ? "Merci, votre retour a été transmis."
          : res.status === 429
            ? "Retour déjà enregistré ou limite atteinte."
            : "Envoi impossible pour le moment.",
      );
    } catch {
      setNote("Envoi impossible pour le moment.");
    }
  }
  return (
    <article className={"cpCard" + (featured ? " cpStar" : "")} data-kind={tag}>
      <div className="cpTop">
        {!logo && d.brandSlug === "prozis" && (
          <span
            aria-hidden="true"
            style={{
              flex: "0 0 74px",
              height: 12,
              background: "url(/images/featured-partner-prozis-50-v2.webp) center -8px / 160px 160px no-repeat",
              filter: "grayscale(1) contrast(2)",
              mixBlendMode: "multiply",
            }}
          />
        )}
        {logo && !broken && (
          <img
            src={logo}
            width="46"
            height="32"
            alt=""
            loading="lazy"
            onError={() => setBroken(true)}
          />
        )}
        {d.partner ? (
          <a href={"/code-promo/" + d.partner}>{d.name}</a>
        ) : (
          <b>{d.name}</b>
        )}
        <button
          type="button"
          className="cpHeart"
          aria-pressed={fav}
          aria-label={"Favori " + d.name + " " + d.value}
          onClick={toggle}
        >
          <Heart size={20} fill={fav ? "currentColor" : "none"} />
        </button>
      </div>
      <div className="cpDeal">
        <strong>{d.value}</strong>
        <span>{tag}</span>
      </div>
      <h3>{d.shortTitle || d.title}</h3>
      <div className="cpInfo">
        {d.minimum == null
          ? "Minimum non précisé"
          : d.minimum === 0
            ? "Sans minimum"
            : "Dès " + euros(d.minimum)}
        {d.expires && <> · Jusqu’au {format(d.expires)}</>}
      </div>
      {(d.summary || d.valueLabel) && <p>{d.summary || d.valueLabel}</p>}
      {result && (
        <div className="cpEstimate">
          Économie estimée <b>{euros(result[0])}</b> · Reste{" "}
          <b>{euros(result[1])}</b> hors port
        </div>
      )}
      <div className="cpFoot">
        {d.brandSlug === "prozis" && state === "Code à reconfirmer" ? (
          d.checked && <small>{format(d.checked)}</small>
        ) : (
          <small>
            {state}
            {d.checked && " · " + format(d.checked)}
          </small>
        )}
        {d.code && (
          <div className="cpCode">
            <code>{d.code}</code>
            <button onClick={copy} aria-live="polite">
              {copied ? (
                <>
                  <Check size={16} /> Copié !
                </>
              ) : (
                <>
                  <Copy size={15} /> Copier le code
                </>
              )}
            </button>
          </div>
        )}
        {d.href && (
          <a
            className="cpGo"
            href={d.href}
            target="_blank"
            rel="nofollow sponsored noopener"
            onClick={() => track(d, "click")}
          >
            Profiter de l’offre <ArrowRight size={17} />
          </a>
        )}
        <details>
          <summary>Conditions et signalement</summary>
          <p>{d.conditions || "Conditions détaillées non communiquées."}</p>
          {d.code && (
            <div className="cpVote">
              {["Ce code fonctionne", "Ce code ne fonctionne pas"].map(
                (l, i) => (
                  <button
                    key={l}
                    disabled={note === "Envoi…" || note.startsWith("Merci")}
                    onClick={() => report(i ? "no" : "yes")}
                  >
                    {l}
                  </button>
                ),
              )}
            </div>
          )}
        </details>
        <div role="status">{note}</div>
      </div>
    </article>
  );
}
export default function PromoBoard({
  items,
  initial,
  page = 1,
  compact = false,
}: {
  items: Deal[];
  initial: string;
  page?: number;
  compact?: boolean;
}) {
  const [time, tick] = useState(initial),
    [changes, setChanges] = useState<Updates>({}),
    [favorites, save] = useState<string[]>([]),
    [warning, warn] = useState("");
  const [query, search] = useState(""),
    [merchant, brand] = useState(""),
    [cat, category] = useState(""),
    [selected, select] = useState<string[]>([]),
    [order, sort] = useState(""),
    [amount, amountTo] = useState(""),
    [index, move] = useState(page);
  useEffect(() => {
    let alive = true;
    const refresh = () => {
      tick(new Date().toISOString());
      fetch("/api/promo", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((v) => {
          if (alive && v?.changes) setChanges(v.changes);
        })
        .catch(() => {});
    };
    const sync = () => save(read());
    save(read());
    refresh();
    const timer = setInterval(refresh, 60000);
    window.addEventListener("storage", sync);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      alive = false;
      clearInterval(timer);
      window.removeEventListener("storage", sync);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  const now = new Date(time);
  const all = items
    .map((d) => update(d, changes[d.key]))
    .filter((d) => isCodePromoOfferActive(d, now));
  const deadline = Math.min(
    ...items
      .flatMap((d) =>
        [d.starts, changes[d.key]?.expires || d.expires].map((s, i) =>
          s?.includes("T") ? Date.parse(s) + i : Infinity,
        ),
      )
      .filter((t) => t > now.getTime()),
  );
  useEffect(() => {
    const ms =
      Math.min(deadline, Math.floor(Date.parse(time) / 60000) * 60000 + 60000) -
      Date.now();
    const id = setTimeout(
      () => tick(new Date().toISOString()),
      Math.max(20, ms),
    );
    return () => clearTimeout(id);
  }, [time, deadline]);
  function toggle(key: string) {
    const a = favorites.includes(key)
      ? favorites.filter((x) => x !== key)
      : [...favorites, key];
    save(a);
    try {
      localStorage.setItem(store, JSON.stringify(a));
    } catch {
      warn("Stockage bloqué. Les favoris restent sur cette page seulement.");
    }
  }
  const flags: Record<string, (d: Deal) => boolean> = {
    "Code promo": (d) => !!d.code,
    "Remise immédiate": (d) => !!d.immediate,
    "Livraison gratuite": (d) => !!d.free,
    "Sans minimum": (d) => d.minimum === 0,
    "Cadeau offert": (d) => kind(d) === "Cadeau",
    "Première commande": (d) => !!d.first,
    Cashback: (d) => d.type === "cashback",
    "Derniers jours": (d) => distance(d.expires, now) <= 7,
    Nouveautés: (d) => {
      const n = distance(d.published || d.starts, now);
      return n <= 0 && n > -7;
    },
    "Mes favoris": (d) => favorites.includes(d.key),
  };
  const cents = /^\d{1,8}([.,]\d{1,2})?$/.test(amount)
    ? Math.round(Number(amount.replace(",", ".")) * 100)
    : 0;
  const staticPages = Math.ceil(
    items.filter((d) => isCodePromoOfferActive(d, new Date(initial))).length /
      size,
  );
  const filtered = !!(
    query ||
    merchant ||
    cat ||
    selected.length ||
    amount ||
    order ||
    index !== page
  );
  const matches = all.filter(
    (d) =>
      (!merchant || merchant === d.name) &&
      (!cat || cat === d.category) &&
      selected.every((k) => flags[k](d)) &&
      clean(query.trim())
        .split(/\s+/)
        .every((word) =>
          clean(
            [d.name, d.code, d.title, d.conditions, d.category].join(" "),
          ).includes(word),
        ),
  );
  const results = cents
    ? matches.filter(d => d.minimum != null && cents >= d.minimum)
    : matches;
  const searching = !!(query.trim() || merchant || cat || selected.length || cents);
  const count = results.length;
  const counter = !count ? "Aucune offre correspondante"
    : count === 1 ? (searching ? "1 offre trouvée" : "1 offre disponible")
    : count + (searching ? " offres trouvées" : " offres disponibles");
  const basket = (cents / 100).toLocaleString("fr-FR") + " €";
  const hidden = matches.length - count;
  const brandName = matches.length && matches.every(d => d.name === matches[0].name)
    ? " " + matches[0].name : "";
  const offers = matches.length + (matches.length === 1 ? " offre" : " offres") + brandName;
  function clearBasket() {
    amountTo("");
    move(1);
  }
  if (order === "date")
    results.sort((a, b) =>
      (b.published || b.starts || "").localeCompare(
        a.published || a.starts || "",
      ),
    );
  if (order === "end")
    results.sort((a, b) => distance(a.expires, now) - distance(b.expires, now));
  if (order === "%" || order === "€")
    results.sort(
      (a, b) =>
        (b.value.includes(order) ? discount(b) : 0) -
        (a.value.includes(order) ? discount(a) : 0),
    );
  const total = Math.max(1, Math.ceil(results.length / size)),
    current = Math.min(index, total);
  const chosen =
    compact || filtered
      ? []
      : results
          .filter(
            (d) =>
              (d.priority ||
                (d.priority == null &&
                  d.featured &&
                  d.expires &&
                  d.verification !== "review")) &&
              d.href,
          )
          .sort((a, b) => (a.priority || 4) - (b.priority || 4))
          .slice(0, 3);
  const stars = current === 1 ? chosen : [];
  const ranked = [...chosen, ...results.filter((d) => !chosen.includes(d))];
  const list = ranked
    .slice((current - 1) * size, current * size)
    .filter((d) => !stars.includes(d));
  function reset() {
    search("");
    select([]);
    category("");
    brand("");
    sort("");
    amountTo("");
    move(1);
  }
  const cards = (data: Deal[], featured = false) => (
    <div className="cpGrid">
      {data.map((d) => (
        <PromoCard
          key={d.key}
          d={d}
          now={now}
          fav={favorites.includes(d.key)}
          toggle={() => toggle(d.key)}
          cents={cents}
          featured={featured}
        />
      ))}
    </div>
  );
  const options = (xs: string[]) =>
    [...new Set(xs)]
      .sort((a, b) => a.localeCompare(b, "fr"))
      .map((n) => <option key={n}>{n}</option>);
  return (
    <div className="tests18 cp">
      {!compact && (
        <section className="testHero">
          <div>
            <div className="cap">Bons Plans Mania　/　Codes promo</div>
            <h1>Codes promo et réductions du moment</h1>
            <p>
              Trouvez votre boutique, comparez les conditions et copiez le code
              avant de commander.
            </p>
            <div className="cpFind">
              <label>
                <Search size={20} />
                <input
                  aria-label="Rechercher une marque, un marchand ou un produit"
                  type="search"
                  value={query}
                  placeholder="Marque, marchand ou produit…"
                  onChange={(e) => {
                    search(e.target.value);
                    move(1);
                  }}
                />
              </label>
              <b aria-live="polite">{counter}</b>
            </div>
            {cents > 0 && (
              <button type="button" onClick={clearBasket}
                aria-label={"Retirer le filtre panier de " + basket}
                style={{marginTop: 12, background: "var(--w)", color: "#fffdfa", borderRadius: 24, padding: "10px 16px", minHeight: 44}}>
                Panier de {basket} actif <span aria-hidden="true">✕</span>
              </button>
            )}
          </div>
        </section>
      )}
      <div className={compact ? "" : "testBody"}>
        {stars.length > 0 && (
          <>
            <h2>
              <TicketPercent /> Les codes promo à ne pas manquer
            </h2>
            {cards(stars, true)}
          </>
        )}
        {!compact && (
          <>
            <section className="cpBasket">
              <ShoppingBag />
              <label htmlFor="cpAmount">
                Combien comptez-vous dépenser ?
              </label>
              <div>
                <input
                  id="cpAmount"
                  inputMode="decimal"
                  placeholder="Montant"
                  value={amount}
                  onChange={(e) => {
                    amountTo(e.target.value);
                    move(1);
                  }}
                />{" "}
                €
              </div>
              <small>
                {amount && !cents
                  ? "Saisissez un montant positif avec deux décimales au maximum."
                  : "Indiquez le montant de vos achats hors livraison pour découvrir les codes promo compatibles avec votre budget et estimer vos économies. Seuls les seuils connus sont pris en compte. Remise à confirmer au panier."}
              </small>
            </section>
            <div className="cpTools">
              <SlidersHorizontal size={19} />
              <select
                aria-label="Marchand"
                value={merchant}
                onChange={(e) => {
                  brand(e.target.value);
                  move(1);
                }}
              >
                <option value="">Tous les marchands</option>
                {options(all.map((d) => d.name))}
              </select>
              <select
                aria-label="Catégorie"
                value={cat}
                onChange={(e) => {
                  category(e.target.value);
                  move(1);
                }}
              >
                <option value="">Toutes les catégories</option>
                {options(all.map((d) => d.category || "Autres"))}
              </select>
              <select
                aria-label="Tri"
                value={order}
                onChange={(e) => {
                  sort(e.target.value);
                  move(1);
                }}
              >
                <option value="">Ordre de la sélection</option>
                <option value="date">Plus récentes</option>
                <option value="%">Réduction en %</option>
                <option value="€">Réduction en €</option>
                <option value="end">Expiration prochaine</option>
              </select>
              <button onClick={reset}>
                <RotateCcw size={15} /> Réinitialiser
              </button>
            </div>
            <div className="cpFilters">
              {Object.keys(flags).map((k) => (
                <button
                  key={k}
                  aria-pressed={selected.includes(k)}
                  onClick={() => {
                    select(
                      selected.includes(k)
                        ? selected.filter((x) => x !== k)
                        : [...selected, k],
                    );
                    move(1);
                  }}
                >
                  {k === "Mes favoris" && <Heart size={14} />} {k}
                </button>
              ))}
            </div>
          </>
        )}
        <div role="status">{warning}</div>
        {!compact && (
          <>
            <h2>{hidden && !count ? "Aucune offre compatible avec votre panier de " + basket + "." : counter}</h2>
            {hidden > 0 && (
              <div style={{background: "#fff6eb", padding: 16, borderRadius: 14}}>
                <p>{count
                  ? hidden + (hidden === 1 ? " autre offre" : " autres offres") + brandName + " à découvrir avec les conditions de chaque offre."
                  : "Nous avons toutefois trouvé " + offers + (matches.length === 1 ? " susceptible" : " susceptibles") + " de vous intéresser."}
                  {" "}Le minimum d’achat dépasse votre panier ou reste à confirmer.
                </p>
                <button type="button" onClick={clearBasket}
                  style={{textDecoration: "underline", fontWeight: 700, minHeight: 44, textAlign: "left", whiteSpace: "normal"}}>
                  {matches.length === 1 ? "Voir l’offre" + brandName : "Voir les " + offers} sans filtre de montant
                </button>
              </div>
            )}
            <p>
              Liens affiliés · Bons Plans Mania peut percevoir une commission
              sur vos achats.
            </p>
          </>
        )}
        {!matches.length && (
          <p>
            {compact
              ? "Aucune offre en cours."
              : "Aucune offre ne correspond à ces critères. Essayez de retirer un filtre."}
          </p>
        )}
        {cards(list)}
        {total > 1 && (
          <nav aria-label="Pages des offres">
            {Array.from({ length: total }, (_, i) => i + 1)
              .filter(
                (n) => n === 1 || n === total || Math.abs(n - current) <= 2,
              )
              .map((n) =>
                filtered || compact || n > staticPages ? (
                  <button
                    key={n}
                    aria-current={current === n ? "page" : undefined}
                    onClick={() => move(n)}
                  >
                    {n}
                  </button>
                ) : (
                  <a
                    key={n}
                    aria-current={current === n ? "page" : undefined}
                    href={route(n)}
                  >
                    {n}
                  </a>
                ),
              )}
          </nav>
        )}
        {!compact && (
          <p>
            <a href="/bons-plans-en-cours">Bons plans en cours</a> ·{" "}
            <a href="/codes-promo-permanents">Codes permanents</a> ·{" "}
            <a href="/code-promo#marques">Toutes les marques</a>
          </p>
        )}
      </div>
    </div>
  );
}
