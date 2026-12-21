import { beautyOffers } from "@/lib/community-products";
import type { Metadata } from "next";
import CommunityProductPage from "@/app/components/CommunityProductPage";

const slug = "armani-acqua-di-gio-eau-de-toilette";
const canonical = `https://bonsplansmania.fr/produit/${slug}`;

export const metadata: Metadata = {
  title: "Acqua di Giò Armani : avis, notes et prix",
  description:
    "Acqua di Giò Eau de Toilette Armani : avis sur ce parfum marin aux notes d’agrumes, romarin, jasmin et muscs, avec les prix vérifiés.",
  alternates: { canonical },
  robots: { index: true, follow: true },
};

export default function AcquaDiGioProductPage() {
  return (
    <CommunityProductPage
      slug={slug}
      brand="Giorgio Armani"
      name="Acqua di Giò Eau de Toilette"
      image="/images/products/armani-acqua-di-gio-eau-de-toilette.png"
      imageAlt="Flacon Giorgio Armani Acqua di Giò Eau de Toilette"
      lead="Le fondateur des parfums marins, sorti en 1996 : notes iodées, bergamote et néroli en tête, romarin et jasmin au cœur, patchouli et musc blanc en fond. Trente ans après, il reste la référence du frais propre."
      idealFor={["Les amateurs de parfums frais et aquatiques", "Un parfum masculin léger pour le quotidien", "Le printemps et l’été"]}
      strengths={["Une fraîcheur marine et agrumée facile à porter", "Un parfum masculin peu sucré adapté au quotidien", "Plusieurs formats disponibles, dont des flacons rechargeables"]}
      watchOut={["Le sillage peut sembler trop léger si vous recherchez un parfum très puissant", "Ne pas le confondre avec Acqua di Giò Eau de Parfum, Profondo ou Parfum", "Les versions rechargeables et classiques n’ont pas toujours le même prix"]}
      editorialNote="Notre avis : Acqua di Giò Eau de Toilette convient particulièrement aux personnes qui recherchent un parfum masculin frais, marin et peu sucré. Le 30 ml rechargeable est intéressant pour commencer, tandis que les flacons de 100 et 200 ml offrent un meilleur prix au millilitre."
      offers={beautyOffers("armani-acqua-di-gio-eau-de-toilette")}
    />
  );
}
