"use client";

import { useState, type ReactNode } from "react";

export type AdventContestFilter = {
  slug: string;
  organizer: string;
  mechanisms: string[];
};

export default function AdventContestFilters({ items, cards }: { items: AdventContestFilter[]; cards: ReactNode[] }) {
  const [mechanism, setMechanism] = useState("");
  const [organizer, setOrganizer] = useState("");
  const organizers = [...new Set(items.map(item => item.organizer))].sort((a, b) => a.localeCompare(b, "fr"));
  const visible = items.map(item => (!mechanism || item.mechanisms.includes(mechanism)) && (!organizer || item.organizer === organizer));
  const count = visible.filter(Boolean).length;
  return <>
    <div style={{ padding: "22px", background: "#fffaf5", border: "1px solid #eadfce", borderRadius: 18, marginBottom: 24 }}>
      <fieldset style={{ border: 0, padding: 0, margin: "0 0 18px" }}>
        <legend style={{ fontWeight: 700, marginBottom: 10 }}>Type de jeu</legend>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
          {[["", "Tous les jeux"], ["instant", "Instant gagnant"], ["draw", "Tirage au sort"]].map(([value, label]) =>
            <button type="button" key={value} aria-pressed={mechanism === value} onClick={() => setMechanism(value)} style={{ padding: "10px 16px", borderRadius: 24, border: "1px solid #9c6476", background: mechanism === value ? "#76223e" : "white", color: mechanism === value ? "white" : "#76223e", cursor: "pointer", fontWeight: 700 }}>{label} ({items.filter(item => (!value || item.mechanisms.includes(value)) && (!organizer || item.organizer === organizer)).length})</button>
          )}
        </div>
      </fieldset>
      <label style={{ display: "block", fontWeight: 700, marginBottom: 8 }} htmlFor="advent-organizer">Site organisateur</label>
      <select id="advent-organizer" value={organizer} onChange={event => setOrganizer(event.target.value)} style={{ width: "100%", maxWidth: 420, minHeight: 44, padding: 10, border: "1px solid #9c6476", borderRadius: 10, background: "white", color: "#352435" }}>
        <option value="">Tous les organisateurs</option>
        {organizers.map(name => <option key={name} value={name}>{name}</option>)}
      </select>
      {(mechanism || organizer) && <button type="button" onClick={() => { setMechanism(""); setOrganizer(""); }} style={{ margin: "10px 0 0 14px", padding: 8, cursor: "pointer", textDecoration: "underline" }}>Réinitialiser</button>}
      <p role="status" aria-live="polite" style={{ margin: "16px 0 0" }}>{count} concours affiché{count > 1 ? "s" : ""}</p>
    </div>
    {count === 0 && <p>Aucun concours pour cette combinaison. Essayez un autre organisateur ou réinitialisez les filtres.</p>}
    <div className="articles-grid">
      {items.map((item, index) => <div key={item.slug} hidden={!visible[index]}>
        <p style={{ margin: "0 0 8px", color: "#76223e", fontSize: ".86rem", fontWeight: 700 }}>{item.organizer} · {item.mechanisms.length ? item.mechanisms.map(type => type === "instant" ? "Instant gagnant" : "Tirage au sort").join(" et ") : "Modalités selon le concours du jour"}</p>
        {cards[index]}
      </div>)}
    </div>
  </>;
}
