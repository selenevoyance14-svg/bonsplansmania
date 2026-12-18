"use client";
import { useEffect, useState } from "react";
import {
  editorialChoices,
  normalizedTerm,
  type GiftChoice,
} from "@/lib/gift-relevance";
const labels = {
  auto: "Automatique",
  favorite: "⭐ Cadeau coup de cœur",
  suitable: "🎁 Adapté aux cadeaux",
  exclude: "❌ Exclu de la Fabrique",
};
export default function GiftChoices({
  items,
}: {
  items: { id: string; title: string; brand: string; merchant: string }[];
}) {
  const [choices, set] = useState<Record<string, GiftChoice> | null>(null);
  const [message, tell] = useState("Chargement…");
  const [busy, lock] = useState(false);
  const [query, search] = useState("");
  const [filter, show] = useState("");
  const [limit, more] = useState(15);
  useEffect(() => {
    fetch("/api/gift-choices")
      .then(async (r) => {
        if (!r.ok) throw Error();
        set(await r.json());
        tell("");
      })
      .catch(() => tell("Classements indisponibles. Rechargez la page."));
  }, []);
  async function save(id: string, choice: GiftChoice) {
    lock(true);
    tell("Enregistrement…");
    try {
      const r = await fetch("/api/gift-choices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, choice }),
      });
      if (!r.ok) throw Error();
      set((old) => ({ ...old, [id]: choice }));
      tell(
        "Classement enregistré. La synchronisation peut prendre quelques instants.",
      );
    } catch {
      tell("Enregistrement impossible. Vérifiez votre session administrateur.");
    } finally {
      lock(false);
    }
  }
  const rows = items.filter(
    (g) =>
      (!filter || filter === (choices?.[g.id] || "auto")) &&
      normalizedTerm([g.brand, g.title, g.merchant].join(" ")).includes(
        normalizedTerm(query),
      ),
  );
  return (
    <details
      style={{ padding: "1rem", background: "#fff9ef", borderRadius: 16 }}
    >
      <summary>Classement des idées cadeaux</summary>
      <p>
        Les choix sont conservés sans modifier les articles. Les prix, les dates
        et les âges restent prioritaires.
      </p>
      <input
        aria-label="Rechercher un cadeau"
        placeholder="Produit, marque ou marchand"
        value={query}
        onChange={(e) => search(e.target.value)}
      />
      <select
        aria-label="Filtrer le classement"
        value={filter}
        onChange={(e) => show(e.target.value)}
      >
        <option value="">Tous les classements</option>
        {editorialChoices.map((k) => (
          <option key={k} value={k}>
            {labels[k]}
          </option>
        ))}
      </select>
      <p role="status">{message}</p>
      {rows.slice(0, limit).map((g) => (
        <label
          key={g.id}
          style={{
            display: "flex",
            gap: 10,
            flexWrap: "wrap",
            justifyContent: "space-between",
            paddingBlock: 10,
          }}
        >
          <span>
            {g.brand} · {g.title} · {g.merchant}
          </span>
          <select
            disabled={!choices || busy}
            value={choices?.[g.id] || "auto"}
            onChange={(e) => save(g.id, e.target.value as GiftChoice)}
          >
            {editorialChoices.map((k) => (
              <option value={k} key={k}>
                {labels[k]}
              </option>
            ))}
          </select>
        </label>
      ))}
      {rows.length > limit && (
        <button onClick={() => more(limit + 20)}>Afficher la suite</button>
      )}
    </details>
  );
}
