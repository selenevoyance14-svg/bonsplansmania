"use client";

import type { ReactNode } from "react";
import { useClock } from "../components/DealPilot";

export default function CarrefourMerchantOffer({ due, children, fallback }: { due: number; children: ReactNode; fallback: ReactNode }) {
  const now = useClock();
  if (now && now < due) return children;
  return <>{fallback}</>;
}
