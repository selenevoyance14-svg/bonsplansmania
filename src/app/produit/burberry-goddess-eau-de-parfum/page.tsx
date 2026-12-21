import { beautyOffers } from "@/lib/community-products";
import type { Metadata } from "next";
import CommunityProductPage from "@/app/components/CommunityProductPage";

const slug = "burberry-goddess-eau-de-parfum";
const canonical = `https://bonsplansmania.fr/produit/${slug}`;

export const metadata: Metadata = {
  title: "Burberry Goddess : avis et où l’acheter",
  description:
    "Burberry Goddess Eau de Parfum : notre présentation, les notes olfactives, les avis de la communauté Bons Plans Mania et où trouver le flacon rechargeable.",
  alternates: { canonical },
  robots: { index: true, follow: true },
};

export default function BurberryGoddessProductPage() {
  return (
    <CommunityProductPage
      slug={slug}
      brand="Burberry"
      name="Goddess Eau de Parfum"
      image="/images/products/burberry-goddess-eau-de-parfum.png"
      imageAlt="Flacon doré Burberry Goddess Eau de Parfum"
      lead="Une vanille en trois textures — infusée, crémeuse et brûlée — relevée par la lavande et le cacao. Le gourmand le plus commenté de ces dernières années, dans un flacon rechargeable."
      idealFor={["Amateurs de parfums vanillés", "Personnes appréciant les senteurs gourmandes", "Automne et hiver"]}
      strengths={["Trio de vanilles reconnaissable", "Lavande qui équilibre le côté gourmand", "Flacon rechargeable"]}
      watchOut={["Peut sembler sucré si vous préférez les parfums frais", "À tester en cas de sensibilité aux parfums puissants", "La tenue varie selon la peau"]}
      editorialNote="Notre avis : Burberry Goddess convient surtout aux personnes qui recherchent une vanille chaleureuse, gourmande et enveloppante. La lavande apporte un contraste aromatique qui évite une impression uniquement sucrée."
      offers={beautyOffers("burberry-goddess-eau-de-parfum")}
    />
  );
}
