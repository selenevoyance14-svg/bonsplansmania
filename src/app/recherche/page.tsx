import { Suspense } from "react";
import Header from "@/app/components/Header";
import SearchClient from "./SearchClient";

export const metadata = {
  title: "Rechercher un bon plan | BonsPlansMania",
  description:
    "Recherchez parmi tous les bons plans, tests gratuits, concours et box beauté de BonsPlansMania.",
  robots: { index: false, follow: true },
};

export default function RecherchePage() {
  return (
    <>
      <Header activePage="/recherche" />
      <Suspense fallback={null}>
        <SearchClient />
      </Suspense>
    </>
  );
}
