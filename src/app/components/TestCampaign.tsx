"use client";
import { useState, useEffect } from "react";
import {
  Gift,
  ArrowRight,
  UsersRound,
  CalendarDays,
  Sparkles,
  Search,
  RotateCcw,
  SlidersHorizontal,
} from "lucide-react";
import { univ, conditions, type Campaign } from "@/lib/test-campaign";
import { parisDay, offerHasEnded } from "@/lib/deal-archive";
import "./tests18.css";

const platformGuide = "/article/top-sites-tester-produits-gratuits-2026";

function GuideInvitation({ catalogue = false }: { catalogue?: boolean }) {
  return (
    <aside className="platformInvite">
      <div>
        <strong>{catalogue ? "Où tester des produits gratuitement ?" : "Envie de tester d’autres produits gratuitement ?"}</strong>
        <p>Comparez 12 plateformes selon vos envies, les frais et les conditions de participation.</p>
      </div>
      <a href={platformGuide}>Découvrir les 12 plateformes <ArrowRight size={17} aria-hidden /></a>
    </aside>
  );
}

function useParisClock() {
  const [now, set] = useState(() => new Date());
  useEffect(() => {
    const tick = () => set(new Date());
    tick();
    const id = setInterval(tick, 15000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);
  return now;
}
const fr = (s: string) =>
  new Date(s.length === 10 ? s + "T12:00Z" : s).toLocaleDateString("fr-FR", {
    timeZone: "Europe/Paris",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
const days = (s: string | undefined, now: Date) =>
  s
    ? (Date.parse(s.length === 10 ? s : parisDay(new Date(s))) -
        Date.parse(parisDay(now))) /
      86400000
    : Infinity;
const ended = (x: Campaign, now: Date) => x.closed || offerHasEnded(x.end, now);
const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/’/g, "'");
function badge(x: Campaign, now: Date) {
  const d = days(x.end, now);
  if (!x.end) return "";
  return d === 0
    ? "Dernier jour"
    : d === 1
      ? "Clôture demain"
      : d === 2
        ? "Plus que 2 jours"
        : d === 3
          ? "Bientôt terminé"
          : days(x.date, now) >= -2
            ? "Nouveau"
            : x.c.includes(6) && x.c.includes(4)
              ? "Vidéo obligatoire"
              : x.c.includes(0)
                ? "Sans réseaux sociaux"
                : x.c.includes(3)
                  ? "Photo demandée"
                  : "";
}
function Meta({ x }: { x: Campaign }) {
  return (
    <div className="meta">
      {x.b && (
        <>
          <b>{x.b}</b>
          <i />
        </>
      )}
      {x.p && (
        <>
          {x.p}
          <i />
        </>
      )}
      {univ[x.u]}
    </div>
  );
}
const isGuide = (x: Campaign) => x.kind === "Guide" && !x.end;
const places = (x: Campaign) =>
  x.q
    ? x.q.toLocaleString("fr-FR") + (x.q === 1 ? " place" : " places")
    : "Non communiqué";
function Card({ x, now, mini }: { x: Campaign; now: Date; mini?: boolean }) {
  if (ended(x, now)) return null;
  const href = "/article/" + x.slug,
    tag = badge(x, now),
    deadline = isGuide(x) ? "Guide pratique" : x.end ? "Jusqu’au " + fr(x.end) : "Clôture à vérifier";
  if (mini)
    return (
      <a className="mini" href={href}>
        <img loading="lazy" src={x.image} alt="" />
        <div>
          <span className="sub">
            {[x.b, tag || x.p].filter(Boolean).join(" · ")}
          </span>
          <strong>{x.n}</strong>
          <span className="date">{deadline}</span>
        </div>
      </a>
    );
  return (
    <article className="testCard">
      <a tabIndex={-1} className={"pic p" + x.rank} href={href}>
        <img loading="lazy" src={x.image} alt={x.alt} />
        {tag && (
          <span className={"chip " + (tag === "Nouveau" ? "green" : "")}>
            <Sparkles size={15} />
            {tag}
          </span>
        )}
      </a>
      <div className="info">
        <Meta x={x} />
        <h3>
          <a href={href}>{x.n}</a>
        </h3>
        <div className="tag">
          <UsersRound size={16} />
          {x.q ? places(x) + " · " : ""}
          {isGuide(x) ? "Guide pratique" : x.r || x.kind}
        </div>
        <div className="date">
          <CalendarDays size={16} /> {deadline}
        </div>
        <p>{x.t}</p>
        <a className="cta" href={href} aria-label={(isGuide(x) ? "Lire le guide " : "Découvrir le test ") + x.n}>
          {isGuide(x) ? "Lire le guide" : "Découvrir le test"} <ArrowRight size={17} />
        </a>
      </div>
    </article>
  );
}
export function TestCard({ x }: { x: Campaign }) {
  const now = useParisClock();
  return ended(x, now) ? null : (
    <div className="tests18">
      <Card x={x} now={now} />
    </div>
  );
}
function section(title: string | null, list: Campaign[], now: Date, mini = false) {
  return list.length ? (
    <section>
      {title && (
        <h2 className="testSection group">
          <Sparkles size={22} />
          {title}
        </h2>
      )}
      <div className={"grid " + (mini ? "small" : "")}>
        {list.map((x) => (
          <Card key={x.slug} x={x} now={now} mini={mini} />
        ))}
      </div>
    </section>
  ) : null;
}
export function TestCatalogue({ items }: { items: Campaign[] }) {
  const now = useParisClock();
  const [filters, set] = useState<Record<string, string>>({}),
    [more, toggle] = useState(false),
    [limit, show] = useState(12);
  const change = (k: string, v: string) => {
    set({ ...filters, [k]: v });
    show(12);
  };
  const reset = () => {
    set({});
    show(12);
  };
  const all = items.filter((x) => !ended(x, now));
  const { u, c, b, p, q, last, s } = filters;
  const matches = all.filter(
    (x) =>
      (!u || univ[x.u] === u) &&
      (!c || x.c.includes(conditions.indexOf(c))) &&
      (!b || x.b === b) &&
      (!p || x.p === p) &&
      (!last || days(x.end, now) <= 3) &&
      norm([x.b, x.p, x.n, x.t].join(" ")).includes(norm(q || "")),
  );
  matches.sort((a, b) =>
    s === "Clôture la plus proche"
      ? days(a.end, now) - days(b.end, now)
      : s === "Le plus de places"
        ? (b.q || 0) - (a.q || 0)
        : b.date.localeCompare(a.date),
  );
  const dated = matches.filter((x) => x.end),
    guides = matches.filter(isGuide),
    unknown = matches.filter((x) => !x.end && !isGuide(x)),
    filtered = Object.values(filters).some(Boolean);
  const tests = dated.filter((x) => x.kind !== "Échantillon");
  const top = [...tests]
    .sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99))
    .slice(0, 3);
  const urgent = tests
    .filter((x) => !top.includes(x) && days(x.end, now) <= 3)
    .slice(0, 3);
  const social = tests
    .filter((x) => !top.includes(x) && !urgent.includes(x) && x.c.includes(0))
    .slice(0, 3);
  const recent = tests
    .filter((x) => ![...top, ...urgent, ...social].includes(x))
    .slice(0, 3);
  const pick = (k: string, label: string, opts: string[]) => (
    <select
      aria-label={label}
      value={filters[k] || ""}
      onChange={(e) => change(k, e.target.value)}
    >
      <option value="">{label}</option>
      {opts.map((v) => (
        <option key={v}>{v}</option>
      ))}
    </select>
  );
  return (
    <main className="tests18">
      <div className="testHero">
        <div>
          <div className="cap">Le rendez-vous des testeurs</div>
          <h1>
            Tests produits <em>gratuits</em>
          </h1>
          <p>
            Un soin à essayer, une poussette à tester en famille… Choisissez la
            mission qui vous ressemble.
          </p>
          <div className="seal">
            <Gift />À découvrir
          </div>
        </div>
      </div>
      <div className="testBody">
        <GuideInvitation catalogue />
        <div className="filter">
          <label className="search">
            <Search size={18} />
            <input
              aria-label="Rechercher"
              type="search"
              value={q || ""}
              placeholder="Rechercher un produit, une marque…"
              onChange={(e) => change("q", e.target.value)}
            />
          </label>
          {pick("u", "Univers", univ)}
          {pick("c", "Conditions", conditions)}
          <button
            className="more"
            aria-expanded={more}
            onClick={() => toggle(!more)}
          >
            <SlidersHorizontal size={16} /> Plus de filtres
          </button>
          <div className="filters2" hidden={!more}>
            {pick(
              "b",
              "Marque",
              [...new Set(all.map((x) => x.b).filter(Boolean))].sort(),
            )}
            {pick(
              "p",
              "Plateforme",
              [...new Set(all.map((x) => x.p).filter(Boolean))].sort(),
            )}
            {pick("s", "Trier", [
              "Nouveautés",
              "Clôture la plus proche",
              "Le plus de places",
            ])}
            <label>
              <input
                type="checkbox"
                checked={!!last}
                onChange={(e) => change("last", e.target.checked ? "1" : "")}
              />{" "}
              Derniers jours
            </label>
          </div>
        </div>
        <div className="row">
          <span className="sub" aria-live="polite">
            {matches.length} résultats · {unknown.length} sans clôture confirmée
          </span>
          <button className="back" onClick={reset}>
            <RotateCcw size={14} /> Réinitialiser
          </button>
        </div>
        {!filtered && (
          <>
            {section("Les tests à ne pas manquer", top, now)}
            {section("Les dernières campagnes", recent, now, true)}
            {section("Derniers jours pour participer", urgent, now, true)}
            {section("Les tests sans réseaux sociaux", social, now, true)}
          </>
        )}
        {section(
          filtered ? "Résultats" : "Tous les tests produits gratuits",
          tests.slice(0, limit),
          now,
        )}
        {tests.length > limit && (
          <button className="back" onClick={() => show(limit + 12)}>
            Afficher plus de tests ↓
          </button>
        )}
        {section(
          "Échantillons gratuits",
          dated.filter((x) => x.kind === "Échantillon"),
          now,
          true,
        )}
        {section("Guides pratiques", guides, now, true)}
        {!!unknown.length && (
          <details
            key={JSON.stringify(filters)}
            open={filtered && !dated.length}
          >
            <summary>
              <span aria-hidden="true">🎁</span> Tests produits sans date de clôture confirmée ({unknown.length})
            </summary>
            <p>
              Certaines campagnes peuvent encore accepter des candidatures.
              Vérifiez leur disponibilité auprès de la marque.
            </p>
            {section(null, unknown, now, true)}
          </details>
        )}
        {!matches.length && (
          <p className="empty">Aucun résultat pour ces critères.</p>
        )}
        <p className="notice">
          Une candidature ne garantit pas la réception d’un produit.
        </p>
      </div>
    </main>
  );
}
export function TestDetail({
  x,
  others,
  url,
  html,
}: {
  x: Campaign;
  others: Campaign[];
  url: string;
  html: string;
}) {
  const now = useParisClock(),
    closed = ended(x, now);
  const guide = isGuide(x);
  const rows = guide ? [] : [
    ["Participation", x.r || x.kind],
    ["Places", places(x)],
    ["Sélection", x.selection && fr(x.selection)],
    ["Période de test", x.w],
    ["Prix conseillé", x.value],
    ["Inscription", x.registration],
    ["Mission", x.t],
  ];
  return (
    <main className="tests18">
      <div className="testBody">
        <div className="row" style={{ margin: "22px 0" }}>
          <a className="back" href="/categorie/test-gratuit">
            ← Tous les tests
          </a>
          <span className="sub">Publié le {fr(x.date)}</span>
        </div>
        <article
          data-content-category="test-gratuit"
          data-content-kind="audience"
          data-content-title={x.n}
          data-affiliate-merchant={x.p || x.b}
        >
          <div className="detail">
            <div className={"pic p" + x.rank}>
              <img src={x.image} alt={x.alt} />
            </div>
            <div className="copy">
              <Meta x={x} />
              <h1>
                {x.rank === 1
                  ? "Poussette Cybex COYA et nacelle pliable"
                  : x.n +
                    (x.b && !norm(x.n).includes(norm(x.b)) ? " " + x.b : "")}
              </h1>
              {guide ? <p>{x.t}</p> : (
              <div className="date">
                <CalendarDays size={18} />{" "}
                {closed
                  ? "Candidatures terminées"
                  : x.end
                    ? "Candidatures jusqu’au " + fr(x.end)
                    : "Clôture non communiquée · ouverture à vérifier"}
              </div>
              )}
              {rows.map(([k, v]) =>
                v ? (
                  <div key={k} className="line">
                    <span>{k}</span>
                    <b>{v}</b>
                  </div>
                ) : null,
              )}
              {!closed && url !== "#" && (
                <>
                  <a
                    className="cta"
                    data-affiliate-position="test"
                    href={url}
                    target="_blank"
                    rel="nofollow sponsored noopener"
                  >
                    {guide ? x.r || "Voir les projets sur " + x.p : x.end
                      ? x.kind === "Échantillon"
                        ? "Demander un échantillon"
                        : "Je souhaite candidater"
                      : "Vérifier auprès de l’organisateur"}{" "}
                    <ArrowRight size={18} />
                  </a>
                  <div className="sub">
                    {guide ? "Consultez les conditions sur le site avant de vous inscrire." : "La participation dépend des conditions de l’organisateur."}
                  </div>
                </>
              )}
            </div>
          </div>
          <div
            className="story"
            dangerouslySetInnerHTML={{
              __html: closed
                ? html.replace(
                    /<a\b[^>]*href=["'](?:https?:|\/go\/)[^>]*>([\s\S]*?)<\/a>/gi,
                    "$1",
                  )
                : html,
            }}
          />
        </article>
        {x.kind === "Test produit" && <GuideInvitation />}
        {section(
          "À découvrir aussi",
          others.filter((t) => t.end && !ended(t, now)).slice(0, 3),
          now,
          true,
        )}
      </div>
    </main>
  );
}
