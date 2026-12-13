import { priorityEligible, parisDay } from "./deal-archive";

export interface Campaign {
  id: string;
  starts: string;
  expires: string;
  code?: string;
  title: string;
  terms: string;
  href: string;
}
export function live(c: Campaign | null, now: number) {
  return c && now >= Date.parse(c.starts) && now < Date.parse(c.expires) + 1000
    ? c
    : null;
}
export const departments = [
  "Courses",
  "Bébé et puériculture",
  "Jouets",
  "Beauté et hygiène",
  "Maison et électroménager",
  "High-tech",
  "Autres",
];
export const benefits = [
  "Remise immédiate",
  "Avantage carte",
  "Code promo",
  "Bon d’achat",
  "Remboursement",
  "Produits à tester",
];
export interface Row {
  slug: string;
  title: string;
  image: string;
  alt: string;
  date: string;
  updated?: string;
  endDate?: string;
  department: string;
  perks: string[];
  selection: boolean;
  evergreen?: boolean;
  checked: string | null;
  until: number;
  paid?: number;
  rate?: number;
  extras: string[];
}
export function selectRows(
  rows: Row[],
  now: number,
  department = "",
  perk = "",
  sort = "",
) {
  const date = new Date(now),
    day = parisDay(date);
  return rows
    .filter(
      (r) =>
        priorityEligible(r, date) &&
        (!department || r.department === department) &&
        (!perk || r.perks.includes(perk)),
    )
    .map((r) => {
      const fresh = r.checked && r.checked <= day && now < r.until;
      return {
        ...r,
        paid: fresh ? r.paid : undefined,
        rate: fresh ? r.rate : undefined,
        extras: fresh ? r.extras : [],
      };
    })
    .sort((a, b) => {
      if (sort === "discount") return (b.rate ?? 0) - (a.rate ?? 0);
      if (!sort) return 0;
      if (a.paid === undefined) return b.paid === undefined ? 0 : 1;
      if (b.paid === undefined) return -1;
      return (a.paid - b.paid) * (sort === "asc" ? 1 : -1);
    });
}
