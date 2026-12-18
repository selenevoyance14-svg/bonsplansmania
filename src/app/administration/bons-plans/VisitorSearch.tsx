"use client";
import { useState } from "react";
import { parisDay } from "@/lib/deal-archive";
import { shift, summarize, type Metric } from "@/lib/search-metrics";
import css from "./searchPanel.module.css";
const api = "/api/search-stats";
export default function VisitorSearch() {
  const today = parisDay();
  const [data, set] = useState<{
      rows: Metric[];
      actions: Record<string, string>;
    }>(),
    [from, start] = useState(shift(today, -6)),
    [to, end] = useState(today),
    [notice, msg] = useState(""),
    [mode, change] = useState("Toutes"),
    [bucket, select] = useState("À examiner");
  async function load() {
    msg("Chargement…");
    try {
      const r = await fetch(api, { cache: "no-store" });
      if (!r.ok) throw Error();
      set(await r.json());
      msg("");
    } catch {
      set(undefined);
      msg("Données inaccessibles. Vérifiez la session.");
    }
  }
  async function save(label: string, action: string) {
    try {
      const r = await fetch(api, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ label, action }),
      });
      if (!r.ok) throw Error();
      set((d) => d && { ...d, actions: { ...d.actions, [label]: action } });
      msg("Enregistré");
    } catch {
      msg("Échec de l’enregistrement");
    }
  }
  const valid =
    from &&
    to &&
    from <= to &&
    to <= today &&
    from >= shift(today, -179) &&
    (2 * (Date.parse(to) - Date.parse(from))) / 86400000 + 2 <=
      181 - (Date.parse(today) - Date.parse(to)) / 86400000;
  const stats = data && valid ? summarize(data.rows, from, to) : undefined;
  return (
    <details
      className={css.panel}
      onToggle={(e) => {
        if (e.currentTarget.open) void load();
      }}
    >
      <summary>Recherches des visiteurs</summary>
      <p>
        Recherches validées avec consentement, regroupées par mots reconnus.
        Clics directs vers les marchands. Compteurs indicatifs, hors saisies en
        cours.
      </p>
      {["Aujourd’hui", "Hier", "7 jours", "30 jours", "90 jours"].map(
        (item, i) => (
          <button
            key={i}
            onClick={() => {
              start(shift(today, [0, -1, -6, -29, -89][i]));
              end(shift(today, i === 1 ? -1 : 0));
            }}
          >
            {item}
          </button>
        ),
      )}
      <label>
        {" "}
        Du{" "}
        <input
          type="date"
          value={from}
          max={today}
          onChange={(e) => start(e.target.value)}
        />
      </label>
      <label>
        {" "}
        au{" "}
        <input
          type="date"
          max={today}
          value={to}
          onChange={(e) => end(e.target.value)}
        />
      </label>
      <button onClick={load}>Actualiser</button>
      <p role="status">
        {valid
          ? notice
          : "Choisissez une période dont la comparaison tient dans les 181 derniers jours."}
      </p>
      {stats && (
        <>
          <h3>
            {stats.total} recherches · période précédente {stats.previous} (
            {stats.total - stats.previous >= 0 ? "+" : ""}
            {stats.total - stats.previous})
          </h3>
          {Object.entries({
            Marques: stats.brands,
            Marchands: stats.merchants,
            Produits: stats.products,
            Budgets: stats.budgets,
          }).map(([name, list]) => (
            <p key={name}>
              <b>{name}</b>{" "}
              {list
                .slice(0, 8)
                .map((x) => x.label + " (" + x.volume + ")")
                .join(" · ") || "—"}
            </p>
          ))}
          {["Toutes", "Sans résultat", "Avec clic"].map((v) => (
            <button key={v} aria-pressed={mode === v} onClick={() => change(v)}>
              {v}
            </button>
          ))}
          <div style={{ overflowX: "auto", maxHeight: 350 }}>
            <table>
              <thead>
                <tr>
                  {[
                    "Recherche",
                    "Volume",
                    "Précédent",
                    "Derniers résultats",
                    "Sans résultat",
                    "Clics",
                  ].map((x) => (
                    <th key={x}>{x}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {stats.top
                  .filter(
                    (v) =>
                      mode === "Toutes" ||
                      (mode === "Avec clic" ? v.clicks : v.empty),
                  )
                  .map((a) => (
                    <tr key={a.label}>
                      <td>{a.label}</td>
                      <td>{a.volume}</td>
                      <td>{a.before}</td>
                      <td>{a.results}</td>
                      <td>{a.empty}</td>
                      <td>{a.clicks}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
          <h3>Opportunités éditoriales</h3>
          {["À examiner", "Idée", "Traité", "Ignoré"].map((b) => (
            <button
              key={b}
              aria-pressed={bucket === b}
              onClick={() => select(b)}
            >
              {b === "Idée" ? "Mes idées" : b}
            </button>
          ))}
          {stats.top
            .filter(
              (a) =>
                a.reason && (data?.actions[a.label] || "À examiner") === bucket,
            )
            .sort((a, b) => b.empty - a.empty)
            .map((a) => {
              const status = data?.actions[a.label] || "À examiner";
              const idea =
                "Préparer " +
                (a.budget ? "une sélection" : "un comparatif") +
                " sur « " +
                a.label +
                " ». Vérifier les articles existants, les offres terminées, les prix, stocks et liens affiliés avant rédaction. Ne pas publier.";
              return (
                <details key={a.label}>
                  <summary>
                    {a.label} · {a.volume} · {a.reason} · {status}
                  </summary>
                  <p>{idea}</p>
                  <button
                    onClick={() =>
                      navigator.clipboard.writeText(idea).then(
                        () => msg("Copié"),
                        () => msg("Copie indisponible"),
                      )
                    }
                  >
                    Copier la consigne pour Codex
                  </button>
                  <a
                    href={"/recherche?q=" + encodeURIComponent(a.label)}
                    target="_blank"
                    rel="noopener"
                  >
                    Rechercher les articles existants
                  </a>
                  <button onClick={() => save(a.label, "Traité")}>
                    Marquer comme traité
                  </button>
                  <button onClick={() => save(a.label, "Idée")}>
                    Ajouter à mes idées
                  </button>
                  <button onClick={() => save(a.label, "Ignoré")}>
                    Ignorer cette suggestion
                  </button>
                  {status !== "À examiner" && (
                    <button onClick={() => save(a.label, "À examiner")}>
                      Réouvrir
                    </button>
                  )}
                </details>
              );
            })}
        </>
      )}
    </details>
  );
}
