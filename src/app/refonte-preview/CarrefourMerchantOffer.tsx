"use client";

import type { ReactNode } from "react";
import { useClock } from "../components/DealPilot";

export default function CarrefourMerchantOffer({ due, children }: { due: number; children: ReactNode }) {
  const now = useClock();
  if (now && now < due) return children;
  return <p>Retrouvez les bons plans Carrefour et les avantages du Club pour vos courses.</p>;
}
