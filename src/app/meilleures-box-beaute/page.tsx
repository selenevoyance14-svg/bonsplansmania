import type { Metadata } from "next";
import Header from "@/app/components/Header";
import { getBeautyBoxCatalog } from "@/lib/beauty-box-catalog";
import { paris, monthLabel, group } from "@/lib/box-plans";
import BeautyBoxFilters from "./BeautyBoxFilters";
export const metadata: Metadata = {
  title: "Meilleures box beauté : prix, avis et comparatif",
  description:
    "Comparez les box beauté par marque et formule, leur contenu, le premier paiement, les frais de livraison et le coût minimum de chaque engagement.",
  alternates: { canonical: "https://bonsplansmania.fr/meilleures-box-beaute" },
  openGraph: {
    title: "Box beauté : le comparatif mis à jour",
    description:
      "Prix, contenu, engagement et offres des principales box beauté.",
    url: "https://bonsplansmania.fr/meilleures-box-beaute",
    type: "website",
  },
};
export default function BeautyBoxesHub() {
  const today = paris();
  const { offers, guides } = getBeautyBoxCatalog(today);
  const guide = guides.find((g) => g.month <= today.slice(0, 7));
  return (
    <>
      <Header activePage="/meilleures-box-beaute" />
      <link
        rel="preload"
        as="fetch"
        href="/meilleures-box-beaute/catalogue.json"
        crossOrigin="anonymous"
      />
      <BeautyBoxFilters />
      <noscript>
        <section className="container">
          <h2>Fiches et guides beauté</h2>
          <p>
            Activez JavaScript pour consulter les tarifs en cours et comparer
            les formules.
          </p>
          {guide && (
            <a href={"/article/" + guide.slug}>
              Guide de {monthLabel(guide.month)}
            </a>
          )}
          <ul>
            {group(offers).map(([o]) => (
              <li key={o.slug}>
                <a href={"/article/" + o.slug}>
                  {o.brand} · {o.name} ·{" "}
                  {monthLabel(o.month || o.checked.slice(0, 7))}
                </a>
              </li>
            ))}
          </ul>
        </section>
      </noscript>
    </>
  );
}
