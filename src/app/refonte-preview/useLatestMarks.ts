import { useEffect, useState } from "react";
import { parisDay } from "@/lib/deal-archive";
import type { Contest } from "@/lib/contests";

type Marks = Record<string, { fav?: boolean; played?: string }>;
const games = "bpm.concours.v1";
const articles = "bpm.latest.v1";
function read(key: string): Marks {
  try {
    const data = JSON.parse(localStorage.getItem(key) || "{}");
    return data && typeof data === "object" && !Array.isArray(data) ? data : {};
  } catch {
    return {};
  }
}
export function useLatestMarks() {
  const [marks, set] = useState<Marks>({});
  const [blocked, warn] = useState(false);
  useEffect(() => {
    const sync = () => set({ ...read(articles), ...read(games) });
    sync();
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  function toggle(
    slug: string,
    contest?: Contest,
    play = false,
    replay = false,
  ) {
    const key = contest ? games : articles;
    const data = read(key);
    const current = blocked ? marks[slug] : data[slug];
    if (
      play &&
      (replay || !current?.played) &&
      contest?.modes.includes(1) &&
      !confirm(
        "Avez-vous utilisé un ticket différent pour cette participation ?",
      )
    )
      return;
    const next = {
      ...current,
      ...(play
        ? {
            played:
              current?.played && !replay ? undefined : parisDay(new Date()),
          }
        : { fav: !current?.fav }),
    };
    set((prev) => ({ ...prev, [slug]: next }));
    try {
      localStorage.setItem(key, JSON.stringify({ ...data, [slug]: next }));
    } catch {
      warn(true);
    }
  }
  return { marks, toggle, blocked };
}
