"use client";
import { useEffect, useState } from "react";
import {
  distance,
  status,
  update,
  type Deal,
  type Updates,
} from "@/lib/promo-rules";
import { isCodePromoOfferActive } from "@/lib/code-promo-status";
import "../../components/tests18.css";
import "../../components/promos.css";
type Data = {
  catalog: Deal[];
  changes: Updates;
  version: string;
  totals: Record<string, Record<string, number>>;
};
const endpoint = "/api/promo?admin=1";
export default function Monitor() {
  const [data, set] = useState<Data>(),
    [message, notify] = useState("Chargement…"),
    [merchant, filter] = useState(""),
    [group, choose] = useState("Actifs"),
    [limit, more] = useState(25),
    [busy, lock] = useState(false);
  useEffect(() => {
    fetch(endpoint, { cache: "no-store" })
      .then(async (r) => {
        if (!r.ok) throw Error();
        const v = await r.json();
        if (!v.catalog) throw Error();
        set(v);
        notify("");
      })
      .catch(() =>
        notify("Connexion au cockpit requise ou service indisponible."),
      );
  }, []);
  const now = new Date();
  const items = (data?.catalog || []).map((d) =>
    update(d, data?.changes[d.key]),
  );
  const rows = items.filter((d) => !merchant || d.name === merchant);
  const groups: Record<string, (d: Deal) => boolean> = {
    Actifs: (d) => isCodePromoOfferActive(d, now),
    "Fin sous 7 jours": (d) =>
      isCodePromoOfferActive(d, now) && distance(d.expires, now) <= 7,
    Signalés: (d) => !!data?.totals[d.key]?.no,
    "À vérifier": (d) =>
      isCodePromoOfferActive(d, now) && status(d, now).includes("reconfirmer"),
    Expirés: (d) => status(d, now) === "Offre expirée",
    "À venir": (d) => status(d, now) === "À venir",
    Archivés: (d) => !!d.archived,
  };
  const list = rows.filter(groups[group]);
  async function send(d: Deal, form: HTMLFormElement, action: string) {
    if (busy || !data) return;
    if (
      action === "archive" &&
      !confirm("Archiver cette offre sans modifier les articles ?")
    )
      return;
    const values = Object.fromEntries(new FormData(form));
    const fields = {
      ...values,
      priority: Number(values.priority),
      minimum:
        values.minimum === "" ? null : Math.round(Number(values.minimum) * 100),
      expires: values.expires || d.expires,
    };
    lock(true);
    try {
      const r = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          key: d.key,
          fields,
          confirmed: !!values.confirmed,
          version: data.version,
        }),
      });
      if (!r.ok) {
        notify(
          r.status === 409
            ? "Autre modification détectée. Rechargez la page."
            : r.status === 422
              ? "Confirmez votre contrôle ou choisissez le statut à reconfirmer."
              : "Enregistrement refusé. Vérifiez la session et les champs.",
        );
        return;
      }
      set({ ...data, ...(await r.json()) });
      notify(
        "Enregistré pour " +
          d.name +
          ". La diffusion peut prendre quelques minutes.",
      );
    } catch {
      notify("Envoi impossible.");
    } finally {
      lock(false);
    }
  }
  return (
    <main className="tests18 cp cpAdmin">
      <a href="/administration/bons-plans">← Cockpit</a>
      <h1>Suivi des codes promo</h1>
      <p>
        Retours et interactions sur 30 jours. Copies et clics uniquement avec
        consentement, dédoublonnés par réseau et jour. Un signalement ne retire
        jamais une offre.
      </p>
      <div role="status">{message}</div>
      {data && (
        <>
          <select
            aria-label="Marchand"
            value={merchant}
            onChange={(e) => {
              filter(e.target.value);
              more(25);
            }}
          >
            <option value="">Tous les marchands</option>
            {[...new Set(items.map((x) => x.name))].sort().map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
          <div className="cpFilters">
            {Object.entries(groups).map(([k, test]) => (
              <button
                key={k}
                aria-pressed={group === k}
                onClick={() => {
                  choose(k);
                  more(25);
                }}
              >
                {k} ({rows.filter(test).length})
              </button>
            ))}
          </div>
          {list.slice(0, limit).map((d) => {
            const t = data.totals[d.key] || {};
            return (
              <details key={d.key + JSON.stringify(data.changes[d.key])}>
                <summary>
                  {d.name} · {d.title} — {status(d, now)}{" "}
                  {d.priority ? "★ " + d.priority : ""}
                </summary>
                <p>
                  Fonctionne {t.yes ?? "—"} · Échecs {t.no ?? "—"} · Copies{" "}
                  {t.copy ?? "—"} · Clics {t.click ?? "—"}
                </p>
                <p>
                  Échéance {d.expires || "inconnue"} · Dernier contrôle{" "}
                  {d.checked || "non renseigné"}
                </p>
                {d.href && (
                  <a
                    href={d.href}
                    target="_blank"
                    rel="nofollow sponsored noopener"
                  >
                    Vérifier chez le marchand ↗
                  </a>
                )}
                {!d.archived && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void send(d, e.currentTarget, "save");
                    }}
                  >
                    <label>
                      Titre
                      <input name="title" defaultValue={d.title} required />
                    </label>
                    <label>
                      Réduction ou avantage
                      <input name="value" defaultValue={d.value} required />
                    </label>
                    <label>
                      Code
                      <input name="code" defaultValue={d.code} />
                    </label>
                    <label>
                      Conditions
                      <textarea name="conditions" defaultValue={d.conditions} />
                    </label>
                    <label>
                      Catégorie
                      <input
                        name="category"
                        required
                        defaultValue={d.category}
                      />
                    </label>
                    <label>
                      Minimum en euros (vide si inconnu)
                      <input
                        name="minimum"
                        type="number"
                        step=".01"
                        min="0"
                        defaultValue={d.minimum == null ? "" : d.minimum / 100}
                      />
                    </label>
                    <label>
                      Nouvelle échéance incluse, heure de Paris (vide pour
                      conserver)
                      <input name="expires" type="date" />
                    </label>
                    <label>
                      Mise en avant
                      <select name="priority" defaultValue={d.priority || 0}>
                        <option value="0">Aucune</option>
                        {[1, 2, 3].map((n) => (
                          <option key={n} value={n}>
                            Position {n} · remplace l’offre actuelle
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Statut
                      <select name="verification" defaultValue={d.verification}>
                        <option value="review">À reconfirmer</option>
                        <option value="merchant">
                          Communiquée par le marchand
                        </option>
                        <option value="tested">Testé au panier</option>
                      </select>
                    </label>
                    <label>
                      <span>
                        <input type="checkbox" name="confirmed" /> J’ai contrôlé
                        la source ou réalisé le test indiqué aujourd’hui.
                      </span>
                    </label>
                    <div className="cpTools">
                      <button className="cpPrimary" disabled={busy}>
                        Enregistrer
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={(e) =>
                          send(d, e.currentTarget.form!, "archive")
                        }
                      >
                        Archiver
                      </button>
                    </div>
                  </form>
                )}
              </details>
            );
          })}
          {list.length > limit && (
            <button onClick={() => more(limit + 25)}>Afficher la suite</button>
          )}
        </>
      )}
    </main>
  );
}
