"use client";
import { useEffect, useRef, useState, Fragment } from "react";
import {
  active,
  defaults,
  delivered,
  group,
  minimum,
  monthLabel,
  paris,
  payments,
  selectOffers,
  suggest,
  type Offer,
  type Filters,
} from "@/lib/box-plans";
import type { getBeautyBoxCatalog } from "@/lib/beauty-box-catalog";
import s from "./page.module.css";
const money = (n: number) =>
  (n / 100).toLocaleString("fr-FR", { style: "currency", currency: "EUR" });
const dateLabel = (date: string) => date.split("-").reverse().join("/");
const kind = (o: Offer) =>
  o.kind === "single"
    ? "Achat unique"
    : o.kind === "flex"
      ? "Sans engagement"
      : "Engagement " + o.months + " mois";
const title = (o: Offer) => [kind(o), o.label].filter(Boolean).join(" · ");
const period = (n: number) =>
  n === 1 ? "par mois" : "tous les " + n + " mois";
function details(o: Offer) {
  const total = delivered(o),
    n = payments(o) - 1;
  return [
    [
      "Premier paiement",
      money(o.first) +
        (o.shipping
          ? " + " + money(o.shipping) + " de port"
          : o.shipping === null
            ? " hors port"
            : ""),
    ],
    [
      "Puis",
      o.next === null
        ? "Aucun prélèvement"
        : (n
            ? n + " mensualités de "
            : o.kind === "fixed"
              ? "Si reconduit, "
              : "") +
          money(o.next) +
          " " +
          (n ? "" : period(o.interval)),
    ],
    ["Livraison", o.delivery],
    [
      "Durée minimale",
      o.kind === "single"
        ? "Un envoi"
        : o.months + " mois · 1 envoi " + period(o.shipmentInterval),
    ],
    [
      "Minimum hors port",
      money(minimum(o)) + (n ? " · 1er paiement inclus" : ""),
    ],
    ["Minimum livré", total === null ? "Port à vérifier" : money(total)],
    ["Reconduction", o.renewal],
    ["Contenu", o.contents],
    ["Relevé", dateLabel(o.checked)],
  ];
}
function Photo({ o }: { o: Offer }) {
  const [failed, setFailed] = useState(false);
  return !o.photo || failed ? (
    <div className={s.neutral}>
      ✧<br />
      {o.brand}
    </div>
  ) : (
    <img
      src={o.photo}
      alt={o.alt}
      loading={o.pick ? "eager" : "lazy"}
      onError={() => setFailed(true)}
    />
  );
}
const budgets = [
  "",
  "2000",
  "3000",
  "5000",
  "6000",
  "10000",
  "20000",
  "25000",
  "45000",
];
const kinds: Record<string, string> = {
  "": "Toutes",
  single: "Achat unique",
  flex: "Sans engagement",
  fixed: "Avec engagement",
  "3": "Engagement 3 mois",
  "6": "Engagement 6 mois",
  "12": "Engagement 12 mois",
};
const sorts: Record<string, string> = {
  "": "Sélection éditoriale",
  first: "Premier paiement ↑",
  high: "Premier paiement ↓",
  min: "Minimum dû ↑",
  brand: "Marque A à Z",
  recent: "Contrôle récent",
};
function field(
  label: string,
  value: string,
  values: string[],
  onChange: (v: string) => void,
  format = (v: string) => v || "Toutes",
) {
  return (
    <label>
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {values.map((v) => (
          <option key={v} value={v}>
            {format(v)}
          </option>
        ))}
      </select>
    </label>
  );
}
const jump = (id: string) =>
  requestAnimationFrame(() => {
    const el = document.getElementById(id);
    el?.focus({ preventScroll: true });
    el?.scrollIntoView({ block: "start" });
  });
type Catalog = ReturnType<typeof getBeautyBoxCatalog>;
export default function BeautyBoxFilters() {
  // Static HTML stays evergreen even between two deployments or without JS.
  const [catalog, save] = useState<Catalog | null>(null);
  const [error, setError] = useState(false);
  const { offers, guides, tests } = catalog ?? {
    offers: [],
    guides: [],
    tests: [],
  };
  const [day, setDay] = useState(""),
    [f, set] = useState(defaults),
    [answers, answer] = useState(defaults),
    [done, finish] = useState(false);
  const [chosen, choose] = useState<Record<string, string>>({}),
    [ids, compare] = useState<string[]>([]),
    [limit, more] = useState(6),
    [notice, say] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    let closed = false;
    let timer: number;
    let request: AbortController | undefined;
    let previous: Catalog | null = null;
    function tick() {
      const now = Date.now();
      setDay(paris(new Date(now)));
      // Align with minute boundaries, including midnight in Paris.
      window.clearTimeout(timer);
      timer = window.setTimeout(tick, 60000 - (now % 60000));
      if (document.hidden || request) return;
      const controller = new AbortController();
      request = controller;
      const timeout = window.setTimeout(() => controller.abort(), 50000);
      fetch("/meilleures-box-beaute/catalogue.json", {
        cache: "no-store",
        signal: controller.signal,
      })
        .then(async (r) => {
          if (!r.ok) throw new Error();
          const next: Catalog = await r.json();
          if (![next.offers, next.guides, next.tests].every(Array.isArray))
            throw new Error();
          if (closed) return;
          if (
            previous &&
            JSON.stringify(previous.offers) !== JSON.stringify(next.offers)
          ) {
            compare([]);
            choose({});
            set(defaults);
            more(6);
            finish(false);
            say("Catalogue actualisé. Filtres et comparaison réinitialisés.");
          }
          previous = next;
          save(next);
          setError(false);
        })
        .catch(() => {
          if (!closed) {
            save(null);
            setError(true);
          }
        })
        .finally(() => {
          window.clearTimeout(timeout);
          request = undefined;
        });
    }
    tick();
    window.addEventListener("focus", tick);
    window.addEventListener("pageshow", tick);
    document.addEventListener("visibilitychange", tick);
    return () => {
      closed = true;
      request?.abort();
      window.clearTimeout(timer);
      window.removeEventListener("focus", tick);
      window.removeEventListener("pageshow", tick);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);
  const month = day.slice(0, 7),
    guide = guides.find((g) => g.month <= month && (!g.end || g.end >= day)),
    all = offers.filter((o) => active(o, day));
  const selected = ids.flatMap((id) => all.filter((o) => o.key === id));
  const list = selectOffers(all, f),
    groups = group(list),
    current = groups.filter(([o]) => o.month === month),
    other = groups.filter(([o]) => !o.month);
  const favorites = current.filter(([o]) => o.favorite);
  const picks = (
    favorites.length
      ? favorites
      : [
          ...current.filter(([o]) => o.pick),
          ...current.filter(([o]) => !o.pick),
        ]
  )
    .slice(0, 3)
    .map((g) => g.find((o) => o.key === chosen[g[0].slug]) || g[0]);
  const suggested = suggest(all, answers);
  const openTests = tests.filter((t) => t.end >= day);
  const structured = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Meilleures box beauté",
    numberOfItems: group(all).length,
    itemListElement: group(all).map(([o], i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: o.brand + " " + o.name,
      url: "https://bonsplansmania.fr/article/" + o.slug,
    })),
  };
  function update(next: Filters) {
    set(next);
    choose({});
    more(6);
  }
  function criteria(v: Filters, change: (v: Filters) => void, quiz = false) {
    const themes = ["", ...new Set(all.flatMap((o) => o.themes))];
    return (
      <>
        {field(
          quiz
            ? "1. Quel budget pour toute la durée minimale, hors port ?"
            : "Minimum hors port",
          v.budget,
          budgets,
          (budget) => change({ ...v, budget }),
          (b) => (b ? "Jusqu’à " + money(+b) : "Sans plafond"),
        )}
        {field(
          quiz ? "2. Quel univers vous attire ?" : "Univers",
          v.theme,
          themes,
          (theme) => change({ ...v, theme }),
          (t) => t || "Tous",
        )}
        {field(
          quiz ? "3. Quelle formule préférez-vous ?" : "Formule",
          v.kind,
          ["", "single", "flex", "fixed", "3", "6", "12"],
          (kind) => change({ ...v, kind }),
          (k) => kinds[k],
        )}
      </>
    );
  }
  function toggle(o: Offer) {
    const exists = ids.includes(o.key);
    compare(
      exists
        ? selected.filter((x) => x.key !== o.key).map((x) => x.key)
        : [...selected.map((x) => x.key), o.key],
    );
    say(o.brand + " · " + title(o) + (exists ? " retirée" : " ajoutée"));
  }
  function card(g: Offer[], quiz = false) {
    const o = g.find((x) => chosen[x.slug] === x.key) || g[0],
      added = ids.includes(o.key);
    return (
      <article
        className={s.card}
        key={o.slug}
        id={quiz ? undefined : o.slug}
        tabIndex={-1}
      >
        <div className={s.top}>
          <Photo key={o.key} o={o} />
          <div>
            <b>{o.brand}</b>
            <h3>{o.name}</h3>
            <p>{o.audience}</p>
          </div>
        </div>
        {g.length > 1 ? (
          field(
            "Formule " + o.brand,
            o.key,
            g.map((x) => x.key),
            (key) => choose({ ...chosen, [o.slug]: key }),
            (key) => title(g.find((x) => x.key === key)!),
          )
        ) : (
          <strong>{title(o)}</strong>
        )}
        <p>{o.contents}</p>
        <dl>
          {details(o)
            .filter(([k]) => k !== "Contenu")
            .map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
        </dl>
        {quiz ? (
          <button onClick={() => applyQuiz(o)}>Voir cette formule</button>
        ) : (
          <>
            <div className={s.actions}>
              <a href={"/article/" + o.slug}>Voir la fiche</a>
              {o.href && (
                <a
                  className={s.fill}
                  href={o.href}
                  data-affiliate-merchant={o.brand}
                  data-affiliate-offer={o.key}
                  data-affiliate-position="comparateur_box"
                  aria-label={
                    "Voir l’offre " +
                    o.brand +
                    " · " +
                    title(o) +
                    " (nouvel onglet)"
                  }
                  target="_blank"
                  rel="nofollow sponsored noopener"
                >
                  Voir l’offre ↗
                </a>
              )}
            </div>
            <button
              disabled={!added && selected.length >= 3}
              aria-pressed={added}
              onClick={() => toggle(o)}
            >
              {added
                ? "✓ Retirer de la comparaison"
                : selected.length >= 3
                  ? "3 formules sélectionnées"
                  : "+ Comparer cette formule"}
            </button>
          </>
        )}
      </article>
    );
  }
  function applyQuiz(o?: Offer) {
    dialog.current?.close();
    update({ ...answers, sort: "min" });
    if (o) {
      choose({ [o.slug]: o.key });
      more(all.length);
    }
    jump(o?.slug || "editions");
  }
  return (
    <main className={s.main}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            catalog
              ? structured
              : {
                  "@context": "https://schema.org",
                  "@type": "CollectionPage",
                  name: "Meilleures box beauté",
                  url: "https://bonsplansmania.fr/meilleures-box-beaute",
                },
          ).replace(/</g, "\\u003c"),
        }}
      />
      <div className={s.wrap}>
        <section className={s.hero}>
          <div>
            <b>Le guide beauté{month && "　/　" + monthLabel(month)}</b>
            <h1>
              Quelle <em>box beauté</em> choisir ?
            </h1>
            <p>
              Un coffret à offrir ou un rendez-vous chaque mois ? Comparez le
              premier paiement, les échéances et la durée de l’engagement.
            </p>
          </div>
          <div>
            <button
              className={s.fill}
              disabled={!all.length}
              onClick={() => dialog.current?.showModal()}
            >
              Trouver ma box en 3 questions　→
            </button>
            <a href="#editions">Accéder aux filtres</a>
          </div>
        </section>
      </div>
      {picks.length > 0 && (
        <section className={s.picks}>
          <div className={s.wrap}>
            <h2>
              {favorites.length
                ? "Les coups de cœur de Nathalie"
                : "À découvrir ce mois-ci"}
            </h2>
            <div className={s.grid}>
              {picks.map((o) => (
                <a key={o.key} href={"#" + o.slug}>
                  <Photo key={o.key} o={o} />
                  <div>
                    <b>{o.brand}</b>
                    <h3>{o.name}</h3>
                    <p>{o.favorite || o.reason || o.pick || o.audience}</p>
                    <strong>
                      {money(o.first)} · {kind(o)}
                    </strong>
                    <small>Minimum {money(minimum(o))} hors port →</small>
                  </div>
                </a>
              ))}
            </div>
          </div>
        </section>
      )}
      <div className={s.wrap}>
        <section id="editions" tabIndex={-1}>
          <div className={s.row}>
            <h2>
              {current.length
                ? current.length + " box de " + monthLabel(month)
                : "Comparer les box beauté"}
            </h2>
            {guide && (
              <a href={"/article/" + guide.slug}>
                {guide.month === month
                  ? "Lire le guide du mois"
                  : "Dernier guide · " + monthLabel(guide.month)}{" "}
                →
              </a>
            )}
          </div>
          {!catalog && (
            <p role="status">
              {error
                ? "Catalogue indisponible. Nouvelle tentative automatique."
                : "Chargement des offres vérifiées…"}
            </p>
          )}
          {catalog && !all.some((o) => o.month === month) && (
            <p>La sélection de {monthLabel(month)} est en préparation.</p>
          )}
          <p>
            Le budget couvre la durée minimale du contrat, hors port. Sans
            engagement, le prélèvement continue jusqu’à résiliation.
          </p>
          <div className={s.filters}>
            <label>
              Recherche
              <input
                type="search"
                value={f.search}
                onChange={(e) => update({ ...f, search: e.target.value })}
                placeholder="Marque, soin…"
              />
            </label>
            {field(
              "Marque",
              f.brand,
              ["", ...new Set(all.map((o) => o.brand).sort())],
              (brand) => update({ ...f, brand }),
            )}
            {criteria(f, update)}
            {field(
              "Trier par",
              f.sort,
              Object.keys(sorts),
              (sort) => update({ ...f, sort }),
              (k) => sorts[k],
            )}
          </div>
          <div className={s.row}>
            <strong role="status">
              {groups.length} box · {list.length} formule
              {list.length !== 1 ? "s" : ""} au total
            </strong>
            <button onClick={() => update(defaults)}>
              Effacer les filtres
            </button>
          </div>
          <small>
            Comparez jusqu’à trois formules, même d’une seule marque. Vos choix
            restent en place lorsque vous filtrez. Bons Plans Mania peut
            percevoir une commission sur les achats via les liens affiliés.
          </small>
          {catalog && !!all.length && !groups.length && (
            <p>
              Aucun résultat. Essayez un autre budget ou effacez les filtres.
            </p>
          )}
          <div className={s.grid}>{current.map((g) => card(g))}</div>
        </section>
        {!!list.length && (
          <details className={s.quick}>
            <summary>
              Comparatif rapide des {list.length} formule
              {list.length > 1 ? "s" : ""}
            </summary>
            <p>
              Les montants des produits inclus ne sont pas d’anciens prix de
              vente. Aucun prix de référence vérifié pour ces coffrets.
            </p>
            <table>
              <thead>
                <tr>
                  <th>Box</th>
                  <th>Formule</th>
                  <th>Premier paiement</th>
                  <th>Minimum hors port</th>
                  <th>Livraison</th>
                </tr>
              </thead>
              <tbody>
                {list.map((o) => (
                  <tr key={o.key}>
                    <th scope="row">
                      <button
                        onClick={() => {
                          choose({ ...chosen, [o.slug]: o.key });
                          more(all.length);
                          jump(o.slug);
                        }}
                      >
                        {o.brand} · {o.name}
                      </button>
                    </th>
                    <td>{title(o)}</td>
                    <td>
                      <span>Au départ </span>
                      {details(o)[0][1]}
                    </td>
                    <td>
                      <span>Minimum hors port </span>
                      {money(minimum(o))}
                    </td>
                    <td>{o.delivery}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        )}
        {!!other.length && (
          <section>
            <h2>Les autres coffrets et offres</h2>
            <div className={s.grid}>
              {other.slice(0, limit).map((g) => card(g))}
            </div>
            {other.length > limit && (
              <button onClick={() => more(limit + 6)}>Voir plus</button>
            )}
          </section>
        )}
        <div role="status" className={selected.length ? s.bar : undefined}>
          {selected.length < ids.length
            ? "Une offre a expiré et a quitté la comparaison."
            : notice}
          {!!selected.length && (
            <button className={s.fill} onClick={() => jump("compare")}>
              Comparer ({selected.length}/3)
            </button>
          )}
        </div>
        {!!selected.length && (
          <section id="compare" tabIndex={-1}>
            <div className={s.row}>
              <h2>Votre comparaison</h2>
              <button
                onClick={() => {
                  compare([]);
                  say("Comparaison effacée");
                  jump("editions");
                }}
              >
                Tout retirer
              </button>
            </div>
            {selected.length === 1 && (
              <p>Ajoutez une deuxième formule pour comparer.</p>
            )}
            <div
              className={s.compare}
              style={{
                gridTemplateColumns:
                  "repeat(" + selected.length + ", minmax(0, 1fr))",
              }}
            >
              {selected.map((o) => (
                <div key={o.key}>
                  <strong>{o.brand}</strong>
                  <p>
                    {o.name} · {title(o)}
                  </p>
                  <button onClick={() => toggle(o)}>Retirer</button>
                </div>
              ))}
              {details(selected[0]).map(([k], i) => (
                <Fragment key={k}>
                  <b>{k}</b>
                  {selected.map((o) => (
                    <div key={o.key}>{details(o)[i][1]}</div>
                  ))}
                </Fragment>
              ))}
            </div>
          </section>
        )}
        <section id="tests-produits">
          <h2>Tests de produits et échantillons gratuits</h2>
          <p>Une candidature ne garantit pas la sélection.</p>
          {openTests.map((t) => (
            <p key={t.slug}>
              <a href={"/article/" + t.slug}>{t.title}</a> · jusqu’au{" "}
              {dateLabel(t.end)}
            </p>
          ))}
          <a href="/tests-produits-gratuits-2026">
            Voir tous les tests produits →
          </a>
        </section>
        <section>
          <h2>Comment résilier sa box beauté ?</h2>
          <p>
            Avant de vous abonner, repérez la date du prochain prélèvement, le
            délai de résiliation et la durée minimale. Vérifiez dans votre
            espace client si la demande se fait en ligne ou par courriel.
            Conservez la confirmation et la date du dernier envoi.
          </p>
          <p>
            Pour un cadeau, choisissez « Achat unique » si vous souhaitez éviter
            tout renouvellement. Une édition limitée peut aussi être proposée
            par abonnement.
          </p>
          <a href="/categorie/box-beaute">
            Tous nos articles sur les box beauté →
          </a>
        </section>
      </div>
      <dialog ref={dialog} aria-labelledby="questions">
        <div className={s.row}>
          <b>En 3 questions</b>
          <button aria-label="Fermer" onClick={() => dialog.current?.close()}>
            ×
          </button>
        </div>
        <h2 id="questions">Quelle box beauté est faite pour vous ?</h2>
        {!done ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              finish(true);
            }}
          >
            {criteria(answers, answer, true)}
            <button className={s.fill}>Voir mes résultats</button>
          </form>
        ) : (
          <>
            <div className={s.row}>
              <button onClick={() => finish(false)}>
                Modifier mes réponses
              </button>
              <button
                onClick={() => {
                  finish(false);
                  answer(defaults);
                }}
              >
                Recommencer
              </button>
              {!!suggested.length && (
                <button className={s.fill} onClick={() => applyQuiz()}>
                  Tous les résultats
                </button>
              )}
            </div>
            {!suggested.length ? (
              <p role="status">
                Aucune formule ne convient. Modifiez une réponse pour élargir
                vos critères.
              </p>
            ) : (
              <div className={s.grid}>
                {suggested.map((o) => card([o], true))}
              </div>
            )}
          </>
        )}
      </dialog>
    </main>
  );
}
