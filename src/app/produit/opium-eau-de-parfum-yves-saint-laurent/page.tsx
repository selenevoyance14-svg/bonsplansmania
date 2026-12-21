import { beautyOffers } from "@/lib/community-products";
import type { Metadata } from "next";
import CommunityProductPage from "@/app/components/CommunityProductPage";

const slug = "opium-eau-de-parfum-yves-saint-laurent";
const canonical = `https://bonsplansmania.fr/produit/${slug}`;

export const metadata: Metadata = {
  title: "Opium YSL : avis, prix et notes du parfum",
  description:
    "Opium Eau de Parfum d’Yves Saint Laurent : notes de myrrhe, vanille et ambre, avis, formats et prix vérifiés chez plusieurs marchands.",
  alternates: { canonical },
  robots: { index: true, follow: true },
};

export default function OpiumProductPage() {
  return (
    <CommunityProductPage
      slug={slug}
      brand="Yves Saint Laurent"
      name="Opium Eau de Parfum"
      image="/images/products/opium-eau-de-parfum-yves-saint-laurent.png"
      imageAlt="Flacon Opium Eau de Parfum d’Yves Saint Laurent"
      lead="Opium est un parfum ambré et épicé construit autour de la myrrhe, de la vanille, de l’ambre et du patchouli. Cette fiche compare les prix des formats disponibles et rassemble les avis de la communauté."
      idealFor={["Les amateurs de parfums ambrés, orientaux et épicés", "Les personnes qui apprécient les senteurs chaudes et enveloppantes", "Un parfum affirmé pour le soir et les saisons fraîches"]}
      strengths={["Accord ambré autour de la myrrhe", "Fond chaud de vanille, ambre et patchouli", "Formats 30, 50 et 90 ml selon les marchands"]}
      watchOut={["Ne pas confondre Opium avec Black Opium", "Son caractère intense peut sembler trop opulent si vous préférez les parfums légers", "Les prix et les disponibilités varient fortement selon la contenance", "L’offre Amazon est une eau de toilette 50 ml, différente de l’eau de parfum"]}
      editorialNote="Notre avis : Opium s’adresse surtout aux personnes qui recherchent un parfum ambré très affirmé. La myrrhe et les épices lui donnent davantage de caractère qu’un parfum gourmand classique."
      offers={beautyOffers("opium-eau-de-parfum-yves-saint-laurent")}
    />
  );
}
