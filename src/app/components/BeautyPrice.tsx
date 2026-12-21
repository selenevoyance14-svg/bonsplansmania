"use client";
import { useEffect, useState } from "react";
import type { CommunityMerchantOffer } from "@/lib/community-products";
import { publicQuote, money } from "@/lib/beauty-prices";
import { parisDay } from "@/lib/deal-archive";

export default function BeautyPrice({
  offer,
}: {
  offer: CommunityMerchantOffer;
}) {
  const [day, setDay] = useState("");
  useEffect(() => {
    const tick = () => setDay(parisDay());
    tick();
    const id = setInterval(tick, 60000);
    return () => clearInterval(id);
  }, []);
  const q = publicQuote(offer, day);
  if (!q) return null;
  return (
    <>
      <strong>{money(q.cents)}</strong>
      {q.before > 0 && (
        <span>
          {q.basis} <del>{money(q.before)}</del> · −{q.percent} %
        </span>
      )}
      <small>Prix relevé le {q.date}</small>
    </>
  );
}
