"use client";
import { useEffect, useMemo, useState } from "react";
import { loadAmazonOffer } from "@/lib/amazon-offer-client";
import { snapshot } from "@/lib/deal-model";
import { parisDay, offerHasEnded } from "@/lib/deal-archive";
import { fresh, type Gift } from "@/lib/gift-engine";
import { type GiftChoice, giftPotential } from "@/lib/gift-relevance";
import { productName } from "@/lib/gift-details";

export function useGiftOffers(gifts: Gift[], pending: Gift[], now: number) {
  const [live, setLive] = useState<Gift[]>([]);
  const [choices, setChoices] = useState<Record<string, GiftChoice>>({});
  useEffect(() => {
    let stop = false;
    async function refresh() {
      try {
        const response = await fetch("/api/gift-choices", {
          cache: "no-store",
        });
        if (response.ok) {
          const values = await response.json();
          if (!stop) setChoices(values);
        }
      } catch {
        /* Keep the last successful classification when offline. */
      }
    }
    refresh();
    window.addEventListener("focus", refresh);
    return () => {
      stop = true;
      window.removeEventListener("focus", refresh);
    };
  }, []);
  useEffect(() => {
    let stop = false,
      index = 0;
    const queue = pending
      .filter((g) => g.asin && !offerHasEnded(g.ends))
      .sort((a, b) => giftPotential(b) - giftPotential(a));
    async function check() {
      while (!stop && index < queue.length) {
        const g = queue[index++],
          asin = g.asin!;
        const offer = snapshot(asin, await loadAmazonOffer(asin));
        if (stop) return;
        if (offer?.available && offer.price && offer.checked) {
          const checked = parisDay(new Date(offer.checked));
          const item = {
            ...g,
            title: productName(g.title),
            price: offer.price / 100,
            checked,
            liveUntil: Date.parse(offer.checked) + 21600000,
          };
          setLive((old) => [...old.filter((x) => x.id !== item.id), item]);
        }
      }
    }
    void check();
    void check();
    return () => {
      stop = true;
    };
  }, [pending]);
  return useMemo(
    () =>
      [...gifts, ...live]
        .map((g) => ({ ...g, choice: choices[g.id] }))
        .filter(
          (g) =>
            g.choice !== "exclude" &&
            g.price !== null &&
            g.price > 0 &&
            fresh(g, now),
        ),
    [gifts, live, choices, now],
  );
}
