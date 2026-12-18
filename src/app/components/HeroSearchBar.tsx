"use client";

import { useEffect, useState } from "react";
import SearchBar from "../recherche/SearchBar";

// Placeholder qui tourne toutes les 3 s pour suggérer des termes de recherche populaires.
const SUGGESTIONS = [
  "cerave",
  "yesstyle",
  "cashback iGraal",
  "code promo Sarenza",
  "box beauté",
  "clarins soldes",
  "amazon prime day",
  "nuxe -30 %",
  "concours affilié",
  "nyx maquillage",
];

export default function HeroSearchBar() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setIndex((i) => (i + 1) % SUGGESTIONS.length);
    }, 3000);
    return () => clearInterval(id);
  }, []);

  const placeholder = `Une marque, un produit… ex: ${SUGGESTIONS[index]}`;

  return (
    <SearchBar hero placeholder={placeholder} />
  );
}
