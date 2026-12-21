import { beautyOffers } from "@/lib/community-products";
import type { Metadata } from "next";
import CommunityProductPage from "@/app/components/CommunityProductPage";

const slug = "prada-paradoxe-eau-de-parfum";
const canonical = `https://bonsplansmania.fr/produit/${slug}`;

export const metadata: Metadata = {
  title: "Prada Paradoxe : avis et où l’acheter",
  description:
    "Prada Paradoxe Eau de Parfum : notre présentation, les notes olfactives, les avis de la communauté Bons Plans Mania et où trouver le flacon triangle.",
  alternates: { canonical },
  robots: { index: true, follow: true },
};

export default function ParadoxeProductPage() {
  return (
    <CommunityProductPage
      slug={slug}
      brand="Prada"
      name="Paradoxe Eau de Parfum"
      image="/images/products/prada-paradoxe-eau-de-parfum.png"
      imageAlt="Flacon triangle Prada Paradoxe Eau de Parfum"
      lead="Un floral ambré construit autour du néroli, de la fleur de jasmin et d’un fond de musc et d’ambre. Portable au quotidien, plus discret que les gourmands du moment, dans le flacon triangle rechargeable de la maison."
      idealFor={["Les amateurs de parfums floraux ambrés", "Les personnes qui apprécient le néroli et le jasmin", "Un parfum féminin polyvalent pour le quotidien"]}
      strengths={["Accord lumineux de néroli et de jasmin", "Fond ambré et musqué", "Petit format 10 ml"]}
      watchOut={["Le format 10 ml s’adresse surtout à la découverte ou au voyage", "La tenue varie selon la peau"]}
      editorialNote="Notre avis : Prada Paradoxe convient surtout aux personnes qui recherchent un floral ambré moderne et facile à porter. Le néroli et le jasmin apportent de la lumière, tandis que les accords ambrés et musqués donnent davantage de douceur."
      offers={beautyOffers("prada-paradoxe-eau-de-parfum")}
    />
  );
}
