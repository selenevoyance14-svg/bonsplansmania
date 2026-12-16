"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import {
  Gift,
  SlidersHorizontal,
  Sparkles,
  ArrowRight,
  EyeOff,
  Scale,
} from "lucide-react";
import {
  loadAmazonOffer,
  type LiveAmazonOffer,
} from "@/lib/amazon-offer-client";
import {
  defaults,
  euros,
  evaluate,
  select,
  states,
  type Entry,
  type Filters,
  type Row,
} from "@/lib/advent-season";
import b from "../meilleures-box-beaute/page.module.css";
import s from "./guide.module.css";
const budgets = ["15", "25", "30", "50", "75", "100", "150"];
const fmt = (day?: string) =>
  day ? day.split("-").reverse().join("/") : "Non renseigné";
const age = (r: Row) =>
  r.age
    ? r.maxAge
      ? r.age + " à " + r.maxAge + " ans"
      : "Dès " + r.age + " ans"
    : "";
const port = (r: Row) =>
  r.shipping == null
    ? "Port à vérifier"
    : r.shipping === 0
      ? "Port inclus"
      : euros(r.shipping);
const fields: Record<string, (r: Row) => string> = {
  Marchand: (r) => r.seller,
  Édition: (r) => String(r.year),
  Public: (r) => [r.who, age(r)].join(" "),
  Cases: (r) => String(r.cases || "Non précisé"),
  Prix: (r) => euros(r.price),
  Port: port,
  "Minimum hors port": (r) => euros(r.min),
  "Total livré": (r) => (r.total ? euros(r.total) : "À vérifier"),
  Disponibilité: (r) => r.state,
  Relevé: (r) => fmt(r.checked),
  Achat: (r) => r.kind,
  Conditions: (r) => r.terms || "—",
};
function plan(r: Row) {
  return (
    r.plan && (
      <p>
        Premier paiement {euros(r.price)}. Puis {r.plan.months - 1} ×{" "}
        {euros(r.plan.next)} sur {r.plan.months} mois au total. Port des
        échéances suivantes {euros(r.plan.fees)}. Reconduction {r.plan.renewal}.
        Résiliation avant le {fmt(r.plan.cancel)}.
      </p>
    )
  );
}
export default function Guide({
  data,
  year,
  demo,
}: {
  data: Entry[];
  year: number;
  demo: boolean;
}) {
  const [now, time] = useState(0),
    [live, update] = useState<Record<string, LiveAmazonOffer | null>>({});
  useEffect(() => {
    let stop = false;
    const tick = () => time(Date.now());
    const refresh = async () => {
      if (demo) return;
      const pairs = await Promise.all(
        data
          .filter((x) => x.asin)
          .map(async (x) => [x.asin, await loadAmazonOffer(x.asin!)]),
      );
      if (!stop) update(Object.fromEntries(pairs));
    };
    tick();
    refresh();
    const t = setInterval(tick, 15000),
      l = setInterval(refresh, 300000);
    window.addEventListener("focus", tick);
    return () => {
      stop = true;
      clearInterval(t);
      clearInterval(l);
      window.removeEventListener("focus", tick);
    };
  }, [data, demo]);
  const rows = data.map((x) => evaluate(x, now, demo, live[x.asin || ""]));
  const [f, set] = useState(defaults),
    [q, draft] = useState(defaults),
    [answers, results] = useState(false),
    [hidden, hide] = useState(false);
  const [ids, pick] = useState<string[]>([]),
    [warning, warn] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const selected = ids.map((id) => rows.find((r) => r.uid === id)!);
  const groups = select(rows, f);
  const eligible = groups
    .map((g) => g.filter((x) => x.eligible).sort((a, b) => a.min! - b.min!)[0])
    .filter(Boolean);
  const favorites = eligible.filter((x) => x.photo && !hidden && !x.plan);
  const picks = [
    ...favorites.filter(
      (x, i) => favorites.findIndex((y) => y.world === x.world) === i,
    ),
    ...favorites,
  ]
    .filter((x, i, a) => a.indexOf(x) === i)
    .slice(0, 3);
  const list = answers
    ? eligible
        .slice(0, 3)
        .map((x) =>
          groups.find((g) => g.includes(x))!.filter((r) => r.eligible),
        )
    : groups;
  function toggle(id: string) {
    if (ids.length === 3 && !ids.includes(id)) {
      warn(
        "Trois offres maximum. Retirez une offre avant d’en ajouter une autre.",
      );
      return;
    }
    warn("");
    pick(ids.includes(id) ? ids.filter((i) => i !== id) : [...ids, id]);
  }
  function jump(id: string) {
    requestAnimationFrame(() => {
      const el = document.getElementById(id);
      el?.focus({ preventScroll: true });
      el?.scrollIntoView();
    });
  }
  function edit() {
    draft(f);
    dialog.current?.showModal();
  }
  function reset() {
    set(defaults);
    results(false);
  }
  function change(k: keyof Filters, v: string, quiz = false) {
    const next = { ...(quiz ? q : f), [k]: v };
    if (k === "who" && v !== "Enfant") next.age = "";
    if (k === "age" && v) next.who = "Enfant";
    if (quiz) draft(next);
    else {
      set(next);
      results(false);
    }
  }
  const options = (k: "brand" | "seller" | "who" | "world") =>
    [...new Set(rows.map((r) => r[k]))].sort();
  const ages = Array.from({ length: 18 }, (_, i) => String(i)).filter((n) =>
    rows.some((r) => r.age && r.age <= +n && (!r.maxAge || r.maxAge >= +n)),
  );
  function control(
    k: keyof Filters,
    label: string,
    opts: string[],
    empty = "Tous",
    quiz = false,
  ) {
    return (
      <label>
        {label}
        <select
          value={(quiz ? q : f)[k]}
          onChange={(e) => change(k, e.target.value, quiz)}
        >
          {empty && <option value="">{quiz ? "Peu importe" : empty}</option>}
          {opts.map((v) => (
            <option key={v} value={v}>
              {k === "budget"
                ? "Jusqu’à " + v + " €"
                : k === "age"
                  ? v + " ans"
                  : v}
            </option>
          ))}
        </select>
      </label>
    );
  }
  function photo(x: Row) {
    return !hidden && x.photo ? (
      <Image
        unoptimized
        width={480}
        height={480}
        src={x.photo}
        alt={"Coffret " + x.brand + " " + x.name + " " + x.year}
      />
    ) : (
      <span className={s.secret}>
        <Gift size={42} />
        Surprise préservée
      </span>
    );
  }
  const relax = (
    [
      "search",
      "seller",
      "brand",
      "state",
      "age",
      "world",
      "who",
      "budget",
    ] as const
  ).find(
    (k) =>
      f[k] &&
      select(rows, { ...f, [k]: "" }).some(
        (g) => !answers || g.some((r) => r.eligible),
      ),
  );
  const names = {
    search: "la recherche",
    seller: "le marchand",
    brand: "la marque",
    state: "la disponibilité",
    age: "l’âge",
    world: "l’univers",
    who: "le destinataire",
    budget: "le plafond",
  };
  return (
    <main className={b.main + " " + s.main}>
      {demo && (
        <div className={s.note}>
          Aperçu privé • Exemples 2026 • Prix et stocks non actualisés
        </div>
      )}
      <div className={b.wrap}>
        <div className={s.hero}>
          <div>
            <b>Le guide de Noël / {year}</b>
            <h1>Quel calendrier de l’Avent choisir en {year} ?</h1>
            <p>
              Pour qui, pour quel budget et avec quelles surprises ? Comparez
              les calendriers sans ouvrir les cases.
            </p>
          </div>
          {data.length > 0 && (
            <div className={s.actions}>
              <button className={s.wine} onClick={edit}>
                <Sparkles size={18} />
                Trouver mon calendrier en 3 questions
              </button>
              <button onClick={() => jump("catalogue")}>
                <SlidersHorizontal size={17} />
                Accéder aux filtres
              </button>
            </div>
          )}
        </div>
        {!data.length ? (
          <section>
            <h2>Les premières éditions se préparent</h2>
            <p>
              Aucun calendrier {year} vérifié pour le moment. En attendant,
              retrouvez les collections précédentes pour repérer vos marques
              préférées.
            </p>
          </section>
        ) : (
          <>
            {picks.length > 0 && !answers && (
              <div className={s.band}>
                <h2>À découvrir cette saison</h2>
                <div className={s.grid}>
                  {picks.map((x) => (
                    <a
                      className={s.tile}
                      key={x.key}
                      href={"#" + encodeURIComponent(x.key)}
                    >
                      {photo(x)}
                      <span>
                        <b>{x.brand}</b>
                        <h3>{x.name}</h3>
                        <small>{x.label}</small>
                        <strong>
                          {euros(x.min)} <ArrowRight size={17} />
                        </strong>
                      </span>
                    </a>
                  ))}
                </div>
              </div>
            )}
            <section id="catalogue" tabIndex={-1}>
              <div className={s.line}>
                <h2>
                  {answers ? "Vos suggestions" : "Les calendriers à comparer"}
                </h2>
                <label>
                  <input
                    type="checkbox"
                    checked={hidden}
                    onChange={(e) => hide(e.target.checked)}
                  />
                  <EyeOff size={16} /> Masquer les photos
                </label>
              </div>
              <small>
                Budget par calendrier, hors port, toutes les échéances
                obligatoires comprises.{" "}
                {demo
                  ? "Exemples historiques de 2026, sans achat."
                  : "Certains liens sont affiliés. Bons Plans Mania peut percevoir une commission."}
              </small>
              {answers ? (
                <div className={s.line}>
                  <button onClick={() => results(false)}>
                    Tous les résultats
                  </button>
                  <button onClick={edit}>Modifier mes réponses</button>
                  <button
                    onClick={() => {
                      reset();
                      draft(defaults);
                      dialog.current?.showModal();
                    }}
                  >
                    Recommencer
                  </button>
                </div>
              ) : (
                <div className={s.filters}>
                  <div>
                    <label>
                      Recherche
                      <input
                        type="search"
                        placeholder="Nom, référence…"
                        value={f.search}
                        onChange={(e) => change("search", e.target.value)}
                      />
                    </label>
                    {control("brand", "Marque", options("brand"), "Toutes")}
                    {control("who", "Pour qui ?", options("who"))}
                    {control(
                      "budget",
                      "Budget hors port",
                      budgets,
                      "Sans plafond",
                    )}
                    {control("world", "Univers", options("world"))}
                    {control(
                      "sort",
                      "Trier par",
                      [
                        "Sélection",
                        "Prix croissant",
                        "Prix décroissant",
                        "Marque A à Z",
                        "Contrôle récent",
                      ],
                      "",
                    )}
                  </div>
                  <details>
                    <summary>Plus de filtres</summary>
                    <div>
                      {control("age", "Âge de l’enfant", ages)}
                      {control("seller", "Marchand", options("seller"))}
                      {control(
                        "kind",
                        "Achat",
                        ["Achat unique", "Abonnement"],
                        "",
                      )}
                      {control("state", "Disponibilité", [...states])}
                    </div>
                  </details>
                </div>
              )}
              <div className={s.line}>
                <strong aria-live="polite">
                  {groups.length} modèle{groups.length === 1 ? "" : "s"} ·{" "}
                  {groups.flat().length} offre
                  {groups.flat().length === 1 ? "" : "s"}
                  {demo ? " de 2026" : ""}
                </strong>
                <button onClick={reset}>Effacer les filtres</button>
              </div>
              {!list.length && (
                <p role="status">
                  Aucun résultat.{" "}
                  {relax
                    ? "Essayez de modifier " + names[relax] + "."
                    : "Essayez un autre univers ou effacez les filtres."}
                </p>
              )}
              <div className={s.grid}>
                {list.map((g) => {
                  const x = g[0];
                  return (
                    <article key={x.key} id={x.key} tabIndex={-1}>
                      {photo(x)}
                      <b>
                        {x.brand} · {x.year}
                      </b>
                      <h3>{x.name}</h3>
                      <small>
                        {[x.who, age(x), x.cases && x.cases + " cases", x.world]
                          .filter(Boolean)
                          .join(" · ")}
                      </small>
                      <p>{x.label}</p>
                      {x.hint && (
                        <details>
                          <summary>
                            <span>Découvrir le contenu</span>
                            <span>Masquer le contenu</span>
                          </summary>
                          {x.hint}
                          {x.open && !hidden && (
                            <Image
                              unoptimized
                              width={480}
                              height={480}
                              loading="lazy"
                              src={x.open}
                              alt={"Contenu du coffret " + x.name}
                            />
                          )}
                        </details>
                      )}
                      {g.map((r) => (
                        <div key={r.uid} className={s.offer}>
                          <div className={s.line}>
                            <strong>{r.seller}</strong>
                            <strong>
                              {r.plan ? "Minimum " : ""}
                              {euros(r.min)}
                            </strong>
                          </div>
                          <small>
                            {r.kind} · {r.state} · {fmt(r.checked)}
                          </small>
                          {plan(r)}
                          <p>
                            {port(r)}
                            {r.total ? " · " + euros(r.total) + " livré" : ""}
                          </p>
                          {r.terms && <small>{r.terms}</small>}
                          {r.buy && (
                            <a
                              className={s.wine}
                              href={"/go/" + r.alias}
                              rel="nofollow sponsored noopener"
                              target="_blank"
                            >
                              Voir chez {r.seller}
                            </a>
                          )}
                          <div className={s.line}>
                            <a href={"/article/" + r.slug}>Voir la fiche</a>
                            <button
                              aria-pressed={ids.includes(r.uid)}
                              onClick={() => toggle(r.uid)}
                            >
                              {ids.includes(r.uid) ? "Retirer" : "Comparer"}
                            </button>
                          </div>
                        </div>
                      ))}
                    </article>
                  );
                })}
              </div>
            </section>
            {!!ids.length && (
              <>
                <aside className={s.bar}>
                  <span role="alert">{warning}</span>
                  <button
                    className={s.wine}
                    onClick={() => jump("comparaison")}
                  >
                    <Scale size={17} />
                    Comparer ({ids.length}/3)
                  </button>
                </aside>
                <section id="comparaison" tabIndex={-1}>
                  <div className={s.line}>
                    <h2>Votre comparaison</h2>
                    <button
                      onClick={() => {
                        pick([]);
                        warn("");
                      }}
                    >
                      Tout retirer
                    </button>
                  </div>
                  <div className={s.table} tabIndex={0}>
                    <table>
                      <thead>
                        <tr>
                          <th>Modèle</th>
                          {selected.map((x) => (
                            <th key={x.uid}>
                              {x.brand} {x.name}
                              <button onClick={() => toggle(x.uid)}>
                                Retirer
                              </button>
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {Object.entries(fields).map(([label, fn]) => (
                          <tr key={label}>
                            <th>{label}</th>
                            {selected.map((x) => (
                              <td key={x.uid}>
                                {fn(x)}
                                {label === "Achat" && plan(x)}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              </>
            )}
            <dialog ref={dialog} aria-label="Trouver mon calendrier">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  set(q);
                  results(true);
                  dialog.current?.close();
                  jump("catalogue");
                }}
              >
                <div className={s.line}>
                  <h3>En 3 questions</h3>
                  <button
                    type="button"
                    aria-label="Fermer"
                    onClick={() => dialog.current?.close()}
                  >
                    ×
                  </button>
                </div>
                {control(
                  "who",
                  "1. Pour qui est le calendrier ?",
                  options("who"),
                  "Tous",
                  true,
                )}
                {q.who === "Enfant" &&
                  control("age", "Âge de l’enfant", ages, "Tous", true)}
                {control(
                  "budget",
                  "2. Quel est le budget maximum hors port ?",
                  budgets,
                  "Tous",
                  true,
                )}
                {control(
                  "world",
                  "3. Quel univers ferait plaisir ?",
                  options("world"),
                  "Tous",
                  true,
                )}
                <small>
                  {q.kind} · {demo ? "Exemples 2026 uniquement. " : ""}Les
                  autres filtres restent appliqués.
                </small>
                <button className={s.wine}>Voir mes suggestions →</button>
              </form>
            </dialog>
          </>
        )}
        <section>
          <h2>Comment bien choisir ?</h2>
          <p>
            Pour un enfant, partez de l’âge conseillé et du temps qu’il aime
            consacrer à une activité. Pour un cadeau à distance, comparez le
            montant livré et vérifiez le délai avant de commander. Un coffret de
            24 produits ne contient pas forcément 24 cases.
          </p>
          <div className={s.line}>
            <a href="/calendriers-de-l-avent-2026">
              Tous les calendriers 2026 →
            </a>
            <a href="/calendriers-de-l-avent-lego-2026">Guide LEGO 2026 →</a>
            <a href="/meilleures-box-beaute">Comparer les box beauté →</a>
          </div>
        </section>
      </div>
    </main>
  );
}
