"use client";
import { useEffect, useState } from "react";
import { COMMUNITY_PRODUCTS } from "@/lib/community-products";
import { readBeautyPicks } from "@/lib/beauty-picks";
export default function BeautyPicks() {
  const [picks, set] = useState<string[] | null>(null);
  const [message, report] = useState("Chargement…");
  const [busy, lock] = useState(false);
  const [search, query] = useState("");
  useEffect(() => {
    readBeautyPicks()
      .then((list) => {
        set(list);
        report("");
      })
      .catch(() => report("Sélection inaccessible. Rechargez la page."));
  }, []);
  async function toggle(slug: string, selected: boolean) {
    lock(true);
    try {
      const res = await fetch("/api/beauty-picks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, selected }),
      });
      if (!res.ok || !(await res.json()).saved) throw Error();
      set((old) =>
        selected ? [...(old || []), slug] : old!.filter((s) => s !== slug),
      );
      report(
        "Sélection enregistrée. La mise à jour du site peut prendre quelques instants.",
      );
    } catch {
      report("Modification non enregistrée. Réessayez dans un instant.");
    } finally {
      lock(false);
    }
  }
  return (
    <div style={{ padding: 14 }}>
      <p role="status">{message}</p>
      {picks && (
        <>
          <label>
            Rechercher parmi les {COMMUNITY_PRODUCTS.length} fiches{" "}
            <input
              type="search"
              value={search}
              onChange={(e) => query(e.target.value)}
              placeholder="Marque ou produit"
            />
          </label>
          <div style={{ maxHeight: 320, overflowY: "auto" }}>
            {COMMUNITY_PRODUCTS.filter((p) =>
              (p.brand + " " + p.name + " " + p.slug)
                .toLowerCase()
                .includes(search.trim().toLowerCase()),
            )
              .sort(
                (a, b) =>
                  Number(picks.includes(b.slug)) -
                  Number(picks.includes(a.slug)),
              )
              .map((p) => (
                <label
                  key={p.slug}
                  style={{ display: "block", padding: 10, cursor: "pointer" }}
                >
                  <input
                    disabled={busy}
                    type="checkbox"
                    checked={picks.includes(p.slug)}
                    onChange={(e) => toggle(p.slug, e.target.checked)}
                  />{" "}
                  <b>{p.brand}</b> · {p.name}
                </label>
              ))}
          </div>
        </>
      )}
    </div>
  );
}
