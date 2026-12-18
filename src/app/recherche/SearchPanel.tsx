"use client";
import { useEffect, useRef } from "react";
import SearchBar, { shortcuts, url } from "./SearchBar";
import css from "./search.module.css";
export default function SearchPanel({ close }: { close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    d.querySelector("input")?.focus();
  }, []);
  return (
    <dialog
      ref={ref}
      className={css.panel}
      onClose={close}
      aria-label="Recherche"
      onClick={(e) => {
        if (e.target === ref.current) ref.current.close();
      }}
    >
      <div className={css.hero}>
        <button
          type="button"
          className={css.close}
          onClick={() => ref.current?.close()}
        >
          Fermer ×
        </button>
        <h2>Que recherchez-vous aujourd’hui ?</h2>
        <SearchBar />
        <nav className={css.chips}>
          {shortcuts.map((s) => (
            <a key={s} href={url(s)}>
              {s}
            </a>
          ))}
        </nav>
      </div>
    </dialog>
  );
}
