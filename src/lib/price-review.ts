import { reviewDue } from "./gift-freshness";

export type PriceReview = {
  checked: string;
  status: "confirmed" | "pending";
  note: string;
};

export function readPriceReview(raw: unknown): PriceReview | undefined {
  if (!raw || typeof raw !== "object") return;
  const { checked, status, note } = raw as Partial<PriceReview>;
  if (typeof checked !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(checked)
    || !Number.isFinite(Date.parse(checked)) || new Date(checked).toISOString().slice(0,10) !== checked
    || (status !== "confirmed" && status !== "pending") || typeof note !== "string" || !note.trim()) return;
  return { checked, status, note: note.trim() };
}

// Seul un relevé de prix explicite peut confirmer un nouveau tarif.
// La modification de la fiche ou un essai d'accès infructueux ne vaut pas relevé.
export function priceState(review: PriceReview, merchant: string, now: number, end?: string) {
  const due = reviewDue(review.checked, merchant, end);
  const observed = Date.parse(review.checked + "T00:00:00+01:00");
  const current = review.status === "confirmed" && observed <= now && now < due;
  const date = review.checked.split("-").reverse().join("/");
  return { current, due, date };
}

export function reviewMessage(review: PriceReview, merchant: string, now: number, end?: string) {
  const { current, date } = priceState(review,merchant,now,end);
  if (review.status === "pending") return "Conditions à reconfirmer · " + review.note;
  return current ? "" : "Prix à recontrôler · dernier relevé du " + date;
}
