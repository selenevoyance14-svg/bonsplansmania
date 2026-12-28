"use client";

import { useEffect, useState } from "react";

export type LiveAmazonOffer = {
  image?: string | null; title?: string | null;
  currency?: string; priceAmount?: number;
  asin?: string; condition?: string; availabilityType?: string;
  price?: string | null;
  oldPrice?: string | null;
  inStock?: boolean;
  checkedAt?: string;
  receivedAt?: number;
  availability?: string | null;
  // Optional: only render when the official API supplies these fields.
  rating?: number | null;
  reviewCount?: number | null;
};
const requests = new Map<string, { expires: number; promise: Promise<LiveAmazonOffer | null> }>();

export function loadAmazonOffer(asin: string, newOnly = false): Promise<LiveAmazonOffer | null> {
  const key = asin.toUpperCase() + (newOnly ? ":new" : "");
  const cached = requests.get(key);
  if (cached && cached.expires > Date.now()) return cached.promise;
  const promise = fetchOffer(asin.toUpperCase(), newOnly);
  requests.set(key, { expires: Date.now() + 5 * 60_000, promise });
  promise.then(offer => {
    if (!offer && requests.get(key)?.promise === promise) requests.delete(key);
  });
  return promise;
}

// Images, titles and prices share a single observation. Retry transient errors only.
async function fetchOffer(key: string, newOnly: boolean): Promise<LiveAmazonOffer | null> {
  const url = `/api/amazon/${encodeURIComponent(key)}?v=2${newOnly ? "&condition=New" : ""}`;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(10_000), cache: "no-cache" });
      if (response.ok) {
        const offer = await response.json() as LiveAmazonOffer;
        if (offer.asin !== key || (newOnly && offer.condition !== "New")) return null;
        const age = Date.now() - Date.parse(offer.checkedAt || "");
        if (age >= 0 && age < 21600000) return offer;
      } else if (response.status < 500) return null;
    } catch { /* Retry once after a timeout or transport failure. */ }
    if (!attempt) await new Promise(resolve => setTimeout(resolve, 750 + Math.random() * 750));
  }
  return null;
}

export function useAmazonOffer(asin?: string, newOnly = false) {
  return useAmazonOfferState(asin, newOnly) ?? null;
}

// undefined while loading, null after a failed lookup.
export function useAmazonOfferState(asin?: string, newOnly = false) {
  const [result, setResult] = useState<{ asin: string; newOnly: boolean; offer: LiveAmazonOffer | null }>();
  useEffect(() => {
    if (!asin) return;
    let active = true;
    const refresh = () => { loadAmazonOffer(asin, newOnly).then(offer => { if (active) setResult({ asin, newOnly, offer: offer ? { ...offer, receivedAt: Date.now() } : null }); }); };
    refresh();
    const timer = setInterval(refresh, 5 * 60_000);
    return () => { active = false; clearInterval(timer); };
  }, [asin, newOnly]);
  return result && result.asin === asin && result.newOnly === newOnly ? result.offer : undefined;
}
