import type { Metadata } from "next";
import { OffersSelectionPage } from "./OffersSelectionPage";

export const metadata: Metadata = {
  title: "Bons plans du jour : coupons Amazon et petits prix",
  description: "Retrouvez les meilleurs bons plans du jour, les coupons Amazon à cocher, les offres remboursées ou cagnottées et les offres E.Leclerc.",
  alternates: { canonical: "https://bonsplansmania.fr/offres-du-jour/partenaire" },
  robots: { index: false, follow: true },
};

export default function OffresDuJourPage() {
  return <OffersSelectionPage selection="partner" />;
}
