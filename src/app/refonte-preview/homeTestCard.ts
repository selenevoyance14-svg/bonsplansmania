import type { Campaign } from "@/lib/test-campaign";

export type HomeTestCard = { title: string; badge: string; sample: boolean };

function freeConfirmed(x: Campaign, summary: string, content: string) {
  const evidence = [x.n, x.t, x.r, summary].join(" ");
  const terms = [evidence, x.value, x.registration, content].join(" ")
    .replace(/(?:avant d[’\x27](?:en )?acheter|ne signifie pas qu’un achat est nécessaire|(?:aucun|sans|ni) (?:achat|frais)(?: préalable)?(?: de (?:port|livraison))?)/gi, "");
  if (x.c.includes(8) || /\bachat\b|achet(?:er|ez)|commandez|rembours|payant|à régler|à votre charge|\bfrais\b|participation financière|coûte|payez|à payer|hors (?:port|livraison)|(?:livraison|port) (?:en sus|variable|dépend)|participation de \d|abonnement obligatoire|(?:port|livraison|envoi)\s*(?:à|:|de)?\s*\d+[,.]?\d*\s*€|non gratuit|pas gratuit/i.test(terms)) return false;
  return /(?:à tester|testez|à essayer|essayez) gratuitement|(?:produit|test|échantillon)s? gratuits?\b|échantillon [^.!?:]{1,35} gratuit\b|produit offert.{0,30}livraison (?:incluse|offerte)/i.test(evidence);
}

export function homeTestCard(x: Campaign, summary: string, content: string): HomeTestCard | undefined {
  if (x.kind === "Guide" || /étude consommateurs/i.test(x.kind)) return;
  const sample = /^échantillon/i.test(x.kind);
  const free = freeConfirmed(x, summary, content);
  const count = x.q && x.q > 0 ? x.q.toLocaleString("fr-FR") : "";
  const name = x.n
    .replace(/^(.+?) recherche \d+ testeurs?\b.*/i, "$1")
    .replace(/^(?:tests? (?:produits? )?(?:: )?|beauté\s*–\s*|testez |devenez testeur pour )/i, "")
    .replace(/\d[\d\s]* (?:personnes|testeurs|testeuses) recherché(?:e)?s? pour /i, "")
    .replace(/\s*(?:à tester|à essayer|gratuit(?:ement|e?s?)?)\b/gi, "")
    .replace(/( – | : )essayer /i, "$1")
    .trim() || x.b || "Produit";
  const brand = x.b && !name.toLowerCase().includes(x.b.toLowerCase()) ? x.b : "";
  const product = brand ? name + " " + brand : name;
  if (sample) {
    const item = product.replace(/^(.*?) : (?:candidatez pour |un )?échantillon\b/i, "$1")
      .replace(/^échantillon\s*/i, "").replace(/: recevez .*$/i, "").trim();
    const label = free ? "Échantillon gratuit" : "Échantillon";
    const title = /échantillons|suspendues/i.test(item) ? item : label + (item.startsWith("de ") ? " " : " : ") + item;
    return { badge: label.toUpperCase(), sample, title: title + (count ? " · " + count + (x.q === 1 ? " place" : " places") : "") };
  }
  const noun = /^(?:base|laque|montre|crème|bougie|palette|routine|trousse|brosse)\b/i.test(name) ? "la "
    : /^(?:gloss|berceau|diagnostic|service|coffret|trio|kit|lave-biberons|casque|masque|sérum|duo|réveil|déodorant)\b/i.test(name) ? "le "
    : /^embout\b/i.test(name) ? "l’" : "";
  const subject = noun + product.charAt(0).toLowerCase() + product.slice(1);
  const call = count + (x.q === 1 ? " testeur recherché" : " testeurs recherchés");
  let title: string;
  if (count) {
    title = noun && !product.includes(" pour ") ? call + " pour " + subject : product + " · " + call;
  } else if (/comment |où vérifier|candidature|suspendu/i.test(product)) {
    title = "Test produit · " + product;
  } else if (noun) {
    title = (free ? "Testez gratuitement " : "Candidatez pour tester ") + subject;
  } else if (/^\d+ /.test(product)) {
    title = product + (free ? " à tester gratuitement" : " à tester");
  } else {
    title = (free ? "Produit à tester gratuitement : " : "Devenez testeur : ") + product;
  }
  return { title, sample, badge: "TEST PRODUIT" };
}
