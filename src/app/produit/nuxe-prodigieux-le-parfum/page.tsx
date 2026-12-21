import { beautyOffers } from "@/lib/community-products";
import type { Metadata } from "next";
import CommunityProductPage from "@/app/components/CommunityProductPage";

const slug = "nuxe-prodigieux-le-parfum";
const canonical = `https://bonsplansmania.fr/produit/${slug}`;

export const metadata: Metadata = {
  title: "Nuxe Prodigieux Le Parfum : avis, notes et prix",
  description:
    "Nuxe Prodigieux Le Parfum : avis sur ses notes de fleur d’oranger, magnolia, vanille et bois de coco, avec le prix du flacon 30 ml vérifié.",
  alternates: { canonical },
  robots: { index: true, follow: true },
};

export default function ProdigieuxProductPage() {
  return (
    <CommunityProductPage
      slug={slug}
      brand="Nuxe"
      name="Prodigieux Le Parfum"
      image="/images/products/nuxe-prodigieux-le-parfum.png"
      imageAlt="Flacon Nuxe Prodigieux Le Parfum au dégradé orangé"
      lead="L’odeur de l’Huile Prodigieuse transposée en parfum : fleur d’oranger, magnolia et vanille sur un fond de bois de coco. Un solaire doux qui sent les vacances, sans l’effet monoï trop appuyé."
      idealFor={[
        "Les personnes qui aiment les parfums solaires et vanillés",
        "Les adeptes de l’odeur de l’Huile Prodigieuse",
        "Un parfum facile à emporter grâce au format 30 ml",
      ]}
      strengths={["Un accord solaire de fleur d’oranger, magnolia et vanille", "Une senteur proche de l’Huile Prodigieuse", "Un flacon compact de 30 ml facile à emporter"]}
      watchOut={["La vanille peut sembler trop présente si vous préférez les parfums très frais", "Ne pas le confondre avec l’Huile Prodigieuse ou Prodigieux Floral Le Parfum", "Comparer les prix pour une même contenance : cette offre concerne le flacon de 30 ml"]}
      editorialNote="Notre avis : Nuxe Prodigieux Le Parfum convient surtout aux personnes qui apprécient les senteurs solaires, florales et vanillées."
      offers={beautyOffers("nuxe-prodigieux-le-parfum")}
    />
  );
}
