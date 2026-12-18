"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import {
  Heart,
  Check,
  Trophy,
  ArrowRight,
  Gift,
  Search,
  CalendarDays,
  RotateCcw,
  SlidersHorizontal,
  UsersRound,
} from "lucide-react";
import { parisDay, offerHasEnded } from "@/lib/deal-archive";
import { gifts, modes, type Contest } from "@/lib/contests";
import "./tests18.css";
import "./contests.css";

type Mark = { fav?: boolean; played?: string };
type Records = Record<string, Mark>;
const key = "bpm.concours.v1";
let records: Records = {},
  blocked = false;
const initial: Records = {};
const listeners = new Set<() => void>();
function read() {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || "{}");
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed))
      records = parsed;
  } catch {
    blocked = true;
  }
  listeners.forEach((f) => f());
}
function subscribe(f: () => void) {
  if (!listeners.size) {
    read();
    window.addEventListener("storage", read);
  }
  listeners.add(f);
  return () => {
    listeners.delete(f);
    if (!listeners.size) window.removeEventListener("storage", read);
  };
}
function useMarks() {
  return useSyncExternalStore(
    subscribe,
    () => records,
    () => initial,
  );
}
function update(x: Contest, change: Mark) {
  if (
    change.played &&
    x.modes.includes(1) &&
    !confirm("Avez-vous utilisé un ticket différent pour cette participation ?")
  )
    return;
  records = { ...records, [x.slug]: { ...records[x.slug], ...change } };
  try {
    localStorage.setItem(key, JSON.stringify(records));
  } catch {
    blocked = true;
  }
  listeners.forEach((f) => f());
}
const localDay = (now: Date) => new Intl.DateTimeFormat("sv-SE").format(now);
const day = (x: Contest) =>
  !x.end ? "" : x.end.length === 10 ? x.end : parisDay(new Date(x.end));
const delta = (date: string, now: Date) =>
  date
    ? (Date.parse(date.slice(0, 10)) - Date.parse(parisDay(now))) / 86400000
    : Infinity;
const ended = (x: Contest, now: Date) =>
  x.closed ||
  (x.local && x.end ? localDay(now) > x.end : offerHasEnded(x.end, now));
function useClock() {
  const [now, set] = useState(() => new Date());
  useEffect(() => {
    const tick = () => set(new Date());
    tick();
    const id = setInterval(tick, 10000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);
  return now;
}
function deadline(x: Contest) {
  if (!x.end) return "Clôture à vérifier";
  const precise = x.end.length > 10;
  return (
    "Jusqu’au " +
    new Intl.DateTimeFormat("fr-FR", {
      dateStyle: "long",
      timeZone: "Europe/Paris",
      ...(precise ? { timeStyle: "short" } : {}),
    }).format(new Date(x.end)) +
    (x.local ? " à 23 h 59, heure locale" : precise ? " (Paris)" : "")
  );
}
function replay(x: Contest, m: Mark, now: Date) {
  return (
    x.modes.includes(8) &&
    x.replay === true &&
    m.played &&
    m.played < parisDay(now) &&
    x.end &&
    !ended(x, now)
  );
}
function Tools({ x, now }: { x: Contest; now: Date }) {
  const m = useMarks()[x.slug] || {};
  return (
    <>
      <div className="gameTools">
        <button
          aria-pressed={!!m.fav}
          onClick={() => update(x, { fav: !m.fav })}
        >
          <Heart size={16} />
          {m.fav ? "Enregistré" : "Favori"}
        </button>
        <button
          aria-pressed={!!m.played}
          onClick={() =>
            update(x, { played: m.played ? undefined : parisDay(new Date()) })
          }
        >
          <Check size={16} />
          {m.played ? "Décocher « J’ai participé »" : "J’ai participé"}
        </button>
      </div>
      {replay(x, m, now) && (
        <button
          className="back"
          onClick={() => update(x, { played: parisDay(new Date()) })}
        >
          {x.modes.includes(1) ? "Nouveau ticket requis · " : ""}J’ai rejoué
          aujourd’hui
        </button>
      )}
    </>
  );
}
function Notice() {
  useMarks();
  return (
    <p className="sub" style={{ margin: "9px 0" }}>
      {blocked
        ? "Sauvegarde locale indisponible. Vos choix peuvent être perdus au rechargement."
        : "Favoris et participations enregistrés uniquement dans ce navigateur, sans compte. Cocher ne vous inscrit pas au jeu."}
    </p>
  );
}
const amount = (x: Contest) =>
  x.cents
    ? (x.cents / 100).toLocaleString("fr-FR", {
        style: "currency",
        currency: "EUR",
      })
    : "";
const mechanics = (x: Contest) =>
  x.modes
    .filter((i) => [4, 5, 6, 7].includes(i))
    .map((i) => modes[i])
    .join(" · ");
const cost = (x: Contest) =>
  x.modes.includes(1)
    ? "Achat obligatoire"
    : x.modes.includes(0)
      ? "Sans obligation d’achat"
      : "";
const fresh = (x: Contest, now: Date) =>
  delta(x.date, now) >= -2 && delta(x.date, now) <= 0;
function fallbackImage(e: React.SyntheticEvent<HTMLImageElement>){
 const img=e.currentTarget
 if(img.dataset.fallback)return
 img.dataset.fallback='true'
 img.alt='Bons Plans Mania'
 img.src='/images/articles/_placeholder-bonsplansmania-beige.png'
}
function Card({
  x,
  now,
  mini = false,
}: {
  x: Contest;
  now: Date;
  mini?: boolean;
}) {
  if (ended(x, now)) return null;
  const href = "/article/" + x.slug,
    d = delta(day(x), now);
  const badge =
    d === 0
      ? "Dernier jour"
      : d === 2
        ? "Plus que 2 jours"
        : d <= 3
          ? "Bientôt terminé"
          : x.modes.includes(1)
            ? "Achat obligatoire"
            : fresh(x, now)
              ? "Nouveau"
              : x.modes.includes(8)
                ? "Chaque jour"
                : x.modes.includes(5)
                  ? "Instant gagnant"
                  : x.modes.includes(2)
                    ? "Sans réseaux sociaux"
                    : x.winners?.includes("gagnants")
                      ? "Plusieurs gagnants"
                      : cost(x);
  if (mini)
    return (
      <a className="mini" href={href}>
        <img onError={fallbackImage} src={x.image} loading="lazy" alt="" />
        <div>
          <span className="sub">
            {x.org} {amount(x)}
          </span>
          <strong>{x.name}</strong>
          <span className="date">{deadline(x)}</span>
        </div>
      </a>
    );
  return (
    <article className="testCard">
      <a className={"pic game" + x.rank} href={href}>
        <img onError={fallbackImage} src={x.image} alt={x.alt} loading="lazy" />
        {badge && (
          <span className="chip">
            <Gift size={16} />
            {badge}
          </span>
        )}
      </a>
      <div className="info">
        <div className="meta">
          <b>{x.org}</b>
        </div>
        <h3>
          <a href={href}>{x.name}</a>
        </h3>
        <div className="sub">
          {x.sub}
          {x.cents && (
            <b className="wine">
              {" "}
              {x.sub ? " · " : ""}
              {amount(x)}
            </b>
          )}
        </div>
        {(x.winners || mechanics(x)) && (
          <div className="tag">
            <UsersRound size={16} />
            {[x.winners, mechanics(x)].filter(Boolean).join(" · ")}
          </div>
        )}
        <div className="date">
          <CalendarDays size={16} />
          {deadline(x)}
        </div>
        <p>{[cost(x), x.conditions].filter(Boolean).join(" · ")}</p>
        <a className="cta" href={href}>
          Découvrir le concours <ArrowRight size={17} />
        </a>
        <Tools x={x} now={now} />
      </div>
    </article>
  );
}
export function ContestCard({ x }: { x: Contest }) {
  const now = useClock();
  return ended(x, now) ? null : (
    <div className="tests18 games">
      <Card x={x} now={now} />
    </div>
  );
}
function section(title: string | null, list: Contest[], now: Date, mini = false) {
  return list.length ? (
    <section>
      {title && (
        <h2 className="testSection group">
          <Trophy />
          {title}
        </h2>
      )}
      <div className={"grid " + (mini ? "small" : "")}>
        {list.map((x) => (
          <Card x={x} key={x.slug} now={now} mini={mini} />
        ))}
      </div>
    </section>
  ) : null;
}
const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/’/g, "'");
export function ContestCatalogue({ items }: { items: Contest[] }) {
  const now = useClock(),
    saved = useMarks();
  const [filters, set] = useState<Record<string, string>>({}),
    [more, toggle] = useState(false),
    [limit, show] = useState(12);
  const { q = "", u, c, v, d, tab, hide } = filters;
  const change = (k: string, value: string) => {
    set({ ...filters, [k]: value });
    show(12);
  };
  const reset = () => {
    set({});
    show(12);
  };
  const week = 6 - ((new Date(parisDay(now)).getUTCDay() + 6) % 7);
  const list = items.filter((x) => {
    if (ended(x, now)) return false;
    const m = saved[x.slug] || {},
      p = x.cents,
      left = delta(day(x), now);
    return (
      (!tab ||
        [true, m.fav, m.played, !m.played, replay(x, m, now), x.advent][
          +tab
        ]) &&
      (!hide || !m.played) &&
      (!u || x.types.includes(+u)) &&
      (!c || x.modes.includes(+c)) &&
      (!v ||
        (p &&
          [
            p < 5000,
            p >= 5000 && p < 10000,
            p >= 10000 && p < 50000,
            p >= 50000 && p <= 100000,
            p > 100000,
          ][+v])) &&
      (!d ||
        [fresh(x, now), left === 0, left >= 0 && left <= week, true][+d]) &&
      normalize([x.name, x.org, x.conditions, x.sub].join(" ")).includes(
        normalize(q),
      )
    );
  });
  if (d === "3")
    list.sort((a, b) => (a.end || "z").localeCompare(b.end || "z"));
  const dated = list.filter((x) => x.end),
    unknown = list.filter((x) => !x.end);
  const used = new Set<string>();
  function take(arr: Contest[]) {
    const chosen = arr.filter((x) => !used.has(x.slug)).slice(0, 3);
    chosen.forEach((x) => used.add(x.slug));
    return chosen;
  }
  const top = take([...dated].sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99)));
  const last = take(
    dated
      .filter((x) => delta(day(x), now) <= 3)
      .sort((a, b) => a.end!.localeCompare(b.end!)),
  );
  const best = take(
    dated.filter((x) => x.cents).sort((a, b) => b.cents! - a.cents!),
  );
  const recent = take(dated.filter((x) => fresh(x, now)));
  const instant = take(dated.filter((x) => x.modes.includes(5)));
  const daily = take(dated.filter((x) => x.modes.includes(8)));
  const pick = (k: string, label: string, opts: string[]) => (
    <select
      aria-label={label}
      value={filters[k] || ""}
      onChange={(e) => change(k, e.target.value)}
    >
      <option value="">{label}</option>
      {opts.map((t, i) => (
        <option key={i} value={i}>
          {t}
        </option>
      ))}
    </select>
  );
  const filtered = Object.values(filters).some(Boolean);
  return (
    <main className="tests18 games">
      <div className="testHero">
        <div>
          <div className="cap">Le rendez-vous des joueurs</div>
          <h1>
            Jeux <em>concours</em>
          </h1>
          <p>
            Choisissez vos cadeaux préférés et retrouvez en un clic les jeux du
            jour.
          </p>
          <div className="seal">
            Bonne chance
            <Gift />
            <span>Avec Nathalie</span>
          </div>
        </div>
      </div>
      <div className="testBody">
        <div className="filter">
          <label className="search">
            <Search size={18} />
            <input
              aria-label="Recherche"
              type="search"
              placeholder="Un cadeau, une marque…"
              value={q}
              onChange={(e) => change("q", e.target.value)}
            />
          </label>
          {pick("u", "Cadeaux", gifts)}
          {pick("c", "Participation", modes)}
          <button
            className="more"
            aria-expanded={more}
            onClick={() => toggle(!more)}
          >
            <SlidersHorizontal size={16} /> Filtres
          </button>
          <div className="filters2" hidden={!more}>
            {pick("v", "Valeur du lot individuel", [
              "Moins de 50 €",
              "50 à moins de 100 €",
              "100 à moins de 500 €",
              "500 à 1 000 €",
              "Plus de 1 000 €",
            ])}
            {pick("d", "Dates", [
              "Nouveautés",
              "Fin aujourd’hui",
              "Fin cette semaine",
              "Clôture la plus proche",
            ])}
            <label>
              <input
                type="checkbox"
                checked={!!hide}
                onChange={(e) => change("hide", e.target.checked ? "1" : "")}
              />{" "}
              Masquer les jeux déjà joués
            </label>
          </div>
        </div>
        <div className="row">
          <div className="gameTabs">
            {[
              "Tous",
              "Mes favoris",
              "Déjà participé",
              "Pas encore joué",
              "Rejouer aujourd’hui",
              ...(items.some((x) => x.advent && !ended(x, now) && x.end) &&
              parisDay(now).slice(5, 7) === "12"
                ? ["Calendriers de l’Avent"]
                : []),
            ].map((t, i) => (
              <button
                key={i}
                aria-pressed={+(tab || 0) === i}
                onClick={() => {
                  set({ ...filters, tab: i ? String(i) : "", hide: "" });
                  show(12);
                }}
              >
                {i === 1 && <Heart size={16} />}
                {t}
              </button>
            ))}
          </div>
          <span aria-live="polite">
            {dated.length} concours datés · {unknown.length} à vérifier
          </span>
          <button className="back" onClick={reset}>
            <RotateCcw size={14} /> Réinitialiser
          </button>
        </div>
        <Notice />
        {parisDay(now).startsWith("2026-12") && (
          <a href="/calendriers-de-l-avent-concours-2026" className="back">
            Tous les calendriers de l’Avent concours 2026 →
          </a>
        )}
        {!filtered && (
          <>
            {section("Les concours à ne pas manquer", top, now)}
            {section("Les nouveaux concours", recent, now, true)}
            {section("Les plus beaux cadeaux à gagner", best, now, true)}
            {section("Dernière chance pour participer", last, now, true)}
            {section("Les instants gagnants", instant, now, true)}
            {section(
              "Les concours auxquels rejouer chaque jour",
              daily,
              now,
              true,
            )}
          </>
        )}
        {section(
          filtered ? "Résultats" : "Tous les jeux concours",
          dated.slice(0, limit),
          now,
        )}
        {dated.length > limit && (
          <button className="more" onClick={() => show(limit + 12)}>
            Afficher plus de concours ↓
          </button>
        )}
        {!!unknown.length && (
          <details
            key={JSON.stringify(filters)}
            open={filtered && !dated.length}
          >
            <summary>
              <span aria-hidden="true">🎁</span> Concours sans date de fin confirmée ({unknown.length})
            </summary>
            <p>
              Ces concours peuvent encore être accessibles. Pensez à vérifier les
              conditions de participation auprès de l’organisateur.
            </p>
            {section(null, unknown, now, true)}
          </details>
        )}
        {!list.length && (
          <p className="empty">Aucun concours pour ces critères.</p>
        )}
      </div>
    </main>
  );
}
export function ContestDetail({
  x,
  url,
  html,
  others,
}: {
  x: Contest;
  url: string;
  html: string;
  others: Contest[];
}) {
  const now = useClock(),
    closed = ended(x, now);
  const rows = [
    ["Organisateur", x.org],
    ["Valeur du lot", amount(x)],
    ["Gagnants", x.winners],
    ["Participation", cost(x)],
    ["Conditions", x.conditions],
    ["Désignation", mechanics(x)],
    ["Fréquence", x.frequency],
  ];
  const safe = closed
    ? html.replace(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi, (link, attrs, label) =>
        /règlement|réglement|modalités|conditions officielles/i.test(label) ||
        /href=["']\/(?!go\/|\/)/i.test(attrs)
          ? link
          : label,
      )
    : html;
  return (
    <main className="tests18 games">
      <div className="testBody">
        <div className="row" style={{ margin: "20px 0" }}>
          <a className="back" href="/categorie/concours">
            ← Tous les concours
          </a>
          <span className="sub">
            Publié le{" "}
            {new Date(x.date).toLocaleDateString("fr-FR", {
              timeZone: "Europe/Paris",
            })}
          </span>
        </div>
        <article
          data-content-category="concours"
          data-content-kind="audience"
          data-content-title={x.name}
          data-affiliate-merchant={x.org}
        >
          <div className="detail">
            <div className="pic">
              <img onError={fallbackImage} src={x.image} alt={x.alt} />
            </div>
            <div className="copy">
              <div className="cap">Jeu concours</div>
              <h1>{x.name}</h1>
              <div className="date">
                <CalendarDays size={18} />
                {closed ? "Ce concours est terminé" : deadline(x)}
              </div>
              {rows.map(([k, v]) =>
                v ? (
                  <div key={k} className="line">
                    <span>{k}</span>
                    <b>{v}</b>
                  </div>
                ) : null,
              )}
              {!closed && (
                <>
                  {url !== "#" && (
                    <a
                      className="cta"
                      href={url}
                      data-affiliate-position="contest"
                      target="_blank"
                      rel="nofollow sponsored noopener"
                    >
                      {x.end
                        ? "Je tente ma chance"
                        : "Vérifier sur le site officiel"}{" "}
                      <ArrowRight size={17} />
                    </a>
                  )}
                  <Tools x={x} now={now} />
                  <Notice />
                </>
              )}
            </div>
          </div>
          <div className="story" dangerouslySetInnerHTML={{ __html: safe }} />
        </article>
        {section(
          "D’autres concours à découvrir",
          others.filter((t) => !ended(t, now)).slice(0, 3),
          now,
          true,
        )}
      </div>
    </main>
  );
}

export function ContestReview({
  items,
}: {
  items: {
    slug: string;
    name: string;
    end?: string;
    closed: boolean;
    alert: boolean;
    review: boolean;
  }[];
}) {
  const [group, set] = useState(0),
    [dates, save] = useState<Record<string, string>>({}),
    [error, warn] = useState(false);
  const key = "bpm.contest.checks";
  useEffect(() => {
    try {
      save(JSON.parse(localStorage.getItem(key) || "{}"));
    } catch {
      warn(true);
    }
  }, []);
  const now = useClock(),
    today = parisDay(now);
  const [statuses, setStatuses] = useState<
    Record<string, { ok?: boolean; status?: number }>
  >({});
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    const slugs = items
      .filter((x) => !x.closed && !offerHasEnded(x.end))
      .map((x) => x.slug);
    async function check() {
      for (let i = 0; i < slugs.length; i += 40) {
        try {
          const res = await fetch(
            "https://bonsplansmania-alerts.selenevoyance14.workers.dev/monitoring/statuses?slugs=" +
              encodeURIComponent(slugs.slice(i, i + 40).join(",")),
            { signal: controller.signal },
          );
          if (!res.ok) throw Error();
          const { results } = await res.json();
          if (!results) throw Error();
          setStatuses((old) => ({ ...old, ...results }));
        } catch {
          if (controller.signal.aborted) return;
          setFailed(true);
        }
      }
    }
    void check();
    return () => controller.abort();
  }, [items]);
  const groups = [
    "Fin aujourd’hui",
    "Trois prochains jours",
    "Terminés",
    "Sans clôture",
    "Liens suspects ou manquants",
    "À vérifier",
    "Contrôles programmés",
  ];
  const lists = groups.map((_, i) =>
    items.filter((x) => {
      const closed = x.closed || offerHasEnded(x.end, now),
        d = delta(
          x.end && x.end.length > 10 ? parisDay(new Date(x.end)) : x.end || "",
          now,
        );
      return [
        !closed && d === 0,
        !closed && d > 0 && d <= 3,
        closed,
        !closed && !x.end,
        !closed && (x.alert || statuses[x.slug]?.ok === false),
        !closed &&
          (statuses[x.slug]?.ok !== true ||
            x.review ||
            x.alert ||
            !x.end ||
            dates[x.slug] <= today),
        !!dates[x.slug],
      ][i];
    }),
  );
  return (
    <details style={{ padding: 16, background: "#fff9f4", color: "#802741" }}>
      <summary>Jeux concours · suivi des clôtures et des liens</summary>
      <p>
        Les contrôles sont programmés sur ce navigateur. Les alertes signalent
        les liens manquants, mal formés ou en échec au dernier contrôle. Les
        liens non contrôlés restent à vérifier.
      </p>
      {failed && (
        <p role="alert">Certains résultats de contrôle sont indisponibles.</p>
      )}
      <select
        aria-label="Suivi des concours"
        value={group}
        onChange={(e) => set(+e.target.value)}
      >
        {groups.map((g, i) => (
          <option value={i} key={i}>
            {g} ({lists[i].length})
          </option>
        ))}
      </select>
      {error && <p role="alert">Sauvegarde locale impossible.</p>}
      {lists[group].map((x) => (
        <form
          key={x.slug}
          onSubmit={(e) => {
            e.preventDefault();
            const next = {
              ...dates,
              [x.slug]: String(new FormData(e.currentTarget).get("date")),
            };
            try {
              localStorage.setItem(key, JSON.stringify(next));
              save(next);
            } catch {
              warn(true);
            }
          }}
        >
          <a href={"/article/" + x.slug}>{x.name}</a> {x.end}{" "}
          {statuses[x.slug]?.ok === false && (
            <b>Échec {statuses[x.slug]?.status}</b>
          )}{" "}
          <input
            aria-label="Prochain contrôle"
            type="date"
            name="date"
            defaultValue={dates[x.slug]}
          />
          <button type="submit">Programmer</button>{" "}
          {dates[x.slug] && (
            <b>
              {dates[x.slug] <= today
                ? "À contrôler"
                : "Prévu le " + dates[x.slug]}
            </b>
          )}
        </form>
      ))}
    </details>
  );
}
