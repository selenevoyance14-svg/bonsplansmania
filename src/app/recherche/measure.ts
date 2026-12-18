import { dimensions } from "@/lib/search-metrics";
type Consent = {
  listenerId?: number;
  eventStatus: string;
  purpose?: { consents: Record<number, boolean> };
  vendor?: { consents: Record<number, boolean> };
};
export function allowed(
  w: {
    dataLayer?: ArrayLike<unknown>[];
    __tcfapi?: (
      op: string,
      v: number,
      cb: (c: Consent, ok: boolean) => void,
      id?: number,
    ) => void;
  },
  run: () => void,
) {
  let state: unknown;
  for (const a of w.dataLayer || [])
    if (
      a?.[0] === "consent" &&
      typeof a[2] === "object" &&
      a[2] &&
      "analytics_storage" in a[2]
    )
      state = a[2].analytics_storage;
  if (state === "denied") return;
  if (!w.__tcfapi) {
    if (state === "granted") run();
    return;
  }
  let done = false;
  w.__tcfapi("addEventListener", 2, (c, ok) => {
    if (
      done ||
      !ok ||
      !["tcloaded", "useractioncomplete"].includes(c.eventStatus)
    )
      return;
    done = true;
    if (c.listenerId != null)
      w.__tcfapi?.("removeEventListener", 2, () => {}, c.listenerId);
    if (
      c.vendor?.consents[755] &&
      c.purpose?.consents[1] &&
      c.purpose.consents[8] &&
      c.purpose.consents[9]
    )
      run();
  });
}
export function measure(
  q: string,
  results: number,
  click: boolean,
  near: number,
) {
  if (
    navigator.webdriver ||
    navigator.doNotTrack === "1" ||
    document.visibilityState !== "visible"
  )
    return;
  try {
    allowed(window as Parameters<typeof allowed>[0], () => {
      const { label } = dimensions(q);
      const key = "search:" + click + ":" + label;
      try {
        if (Date.now() - Number(sessionStorage.getItem(key)) < 60000) return;
        sessionStorage.setItem(key, String(Date.now()));
        void fetch("/api/search-stats", {
          method: "POST",
          referrerPolicy: "no-referrer",
          credentials: "omit",
          keepalive: true,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ label, results, click, near }),
        }).catch(() => {});
      } catch {}
    });
  } catch {}
}
