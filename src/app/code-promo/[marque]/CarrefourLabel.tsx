"use client";

import { useEffect, useState } from "react";

const end = Date.parse("2027-01-01T00:00:00+01:00");

export default function CarrefourLabel({ fallback }: { fallback: string }) {
  const [active, setActive] = useState(false);
  useEffect(() => {
    const remaining = end - Date.now();
    if (remaining <= 0) return;
    setActive(true);
    const timer = window.setTimeout(() => setActive(false), remaining);
    return () => window.clearTimeout(timer);
  }, []);
  return active ? "Utiliser le code MAGIE20 chez Carrefour" : fallback;
}
