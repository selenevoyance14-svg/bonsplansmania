import {existsSync} from "node:fs";
import type {Article} from "@/lib/articles";
import {purchaseTerms,withoutAmount} from "@/lib/article-commerce";
import {priceState} from "@/lib/price-review";
import {recentObservation} from "@/lib/offer-observation";
import {cents,money} from "@/lib/deal-model";

// Les notes de contrôle et les modalités de livraison restent sur la fiche.
export function homeConditions(article: Article, terms = purchaseTerms(article)) {
  if (article.meta.slug === "ninja-precisionpro-2-1l-carrefour-janvier-2027") {
    return terms.replace("Remise immédiate", "40 € de remise immédiate sans carte");
  }
  if (!article.meta.priceReview) return terms;
  if (/avantage club/i.test(terms)) return "Avantage Club sur un prochain achat";
  if (/retrait selon magasin/i.test(terms)) return "Retrait en magasin uniquement";
  if (/achat unique|tarif sans abonnement/i.test(terms)) return "Achat unique";
  return "";
}

// Les montants restent issus de la fiche. Ne jamais associer le tarif
// d'une ligne de tableau à la variante d'une autre ligne.
export function todayCopy(article:Article){
  const {meta:m,content}=article;
  const text=content.replaceAll("*","");
  const terms=purchaseTerms(article);
  const merchant=m.merchant?.replace(/^fr\.loccitane\.com$/i,"L’Occitane") || (m.amazonAsin?"Amazon":"Bon plan");
  const price=cents(m.price), ref=cents(m.prix_origine);

  let title=withoutAmount(m.title).replace(/\s+chez [^,]+$/i,"");
  if(title.toLowerCase().startsWith(merchant.toLowerCase())){
    title=title.slice(merchant.length).replace(/^\s*[–:—-]\s*/,"")||merchant;
  }
  let photo=m.image;
  let hint=m.description?.split(/(?<=[.!?])\s/)[0]||"";
  if(hint.length>110 || /€|%|promo|offert/i.test(hint))hint="";
  let note=homeConditions(article, terms);
  let action="Voir les détails";
  // Le tarif de départ reste qualifié dans le titre et ne sert pas aux calculs de remise.
  const startingPrice = m.price?.match(/^\s*dès\s+(.+)$/i)?.[1];
  // Une note de contrôle peut accompagner un prix confirmé sans le masquer.
  const reviewed = !m.amazonAsin && m.priceReview
    ? priceState(m.priceReview, merchant, Date.now(), m.endDate).current
    : undefined;
  const fresh = reviewed ?? recentObservation(content,m.merchant||"");
  let show=!!m.amazonAsin || (!!(price || cents(startingPrice)) && fresh && (reviewed ?? !terms));
  let primaryOffer: string | undefined;
  // La présence du prix ne détermine pas la destination d’un produit.
  let internal=!m.productHeading && (!!terms || !show);
  let before = reviewed && m.referenceLabel && price && ref && ref > price ? m.prix_origine : undefined;
  const shipping=text.match(/Colissimo \| ([\d,]+ €), soit ([\d,]+ €) livré/);
  const renewal=text.match(/Mois suivants \| ([\d,]+ €) par box/);
  const products=m.title.match(/(\d+) produits .*trousse offerte dès ([\d,]+ €)/i);
  const gifts=m.title.match(/(\d+) crackers .*soit ([\d,]+ €) par cadeau/);
  const shade=text.match(/\[Correcteur (\d+) (\w+)\].*?\| ([\d,]+ €) \| ([\d,]+ €)/);
  const foundation=text.match(/\[Fond de teint ([^,\]]+).*?\| [\d,]+ € \| ([\d,]+ €)/);
  const low=text.match(/Prix le plus bas des 30 jours précédents selon [^|]+\| ([\d,]+ €)/i);
  if(shipping && renewal && /abonnement/i.test(m.description) && price){
    show=fresh && price+Number(cents(shipping[1]))===cents(shipping[2]);
    title=m.title.match(/\d+ produits/)?.[0] || title;
    if(/quatre routines/i.test(m.description) && /Noël/.test(m.title) && /duo Baïja/.test(m.title)){
      const festive=m.image?.replace(/\.png$/,"-sapin.png");
      if(festive?.startsWith("/images/") && existsSync("public"+festive))photo=festive;
      hint=title+" réunis dans un colis, dont le duo Baïja.";
      title="4 routines pour Noël";
    }
    note=show?`+ ${shipping[1]} de port · Premier colis à ${shipping[2]} livré. Puis abonnement à ${renewal[1]}/mois jusqu’à résiliation.`:"Consulter les conditions d’abonnement";
    action="Voir l’abonnement";internal=false;
  }else if(products && /salle de bains|shampoing/i.test(text) && ref && price && ref>price && text.includes(m.prix_origine+" au catalogue")){
    title=products[1]+" essentiels de salle de bains";
    hint="Un panier à composer en ajoutant chaque produit séparément.";
    action="Voir les "+products[1]+" produits";internal=true;
    note=show?`${money(ref-price)} de moins qu’au catalogue. Trousse dès ${products[2]} selon éligibilité.`:note;
  }else if(shade && /boho/i.test(m.title) && foundation && price && price===cents(shade[4])){
    title="Correcteur "+shade[2]+" de Boho";
    hint="Pour retrouver la bonne teinte, repère le numéro "+shade[1]+" sur le stick.";
    show=fresh;internal=false;action="Voir le correcteur";
    // La carte met en avant le correcteur, le fond de teint reste dans les détails.
    primaryOffer=shade[0].match(/\(\/go\/([\w-]+)\)/)?.[1];
    if(ref===cents(shade[3]))before=m.prix_origine;
    note=show?`Stick seul, hors port. Fond de teint ${foundation[1]} vendu séparément à ${foundation[2]}.`:"";
  }else if(gifts && /Noël/i.test(text) && price && Number(gifts[1])*Number(cents(gifts[2]))===price){
    title=gifts[1]+" crackers de Noël";action="Voir le coffret";internal=false;
    primaryOffer=text.match(/\[([^\]]*crackers[^\]]*)\]\(\/go\/([\w-]+)\)/i)?.[2];
    hint=/deux mini-soins/.test(m.description)?"Deux mini-soins dans chaque papillote à partager entre proches.":hint;
    note=show?`Prix du coffret · ${gifts[2]} par personne hors port en le partageant.`:note;
  }else if(/Hello Kitty/.test(title) && /88209/.test(text) && /dès 6 ans/.test(m.description)){
    title="L’atelier bijoux Hello Kitty";
    hint=m.description.split(" pour créer")[0]+" pour créer ses bijoux.";
    note="Lansay 88209 · Dès 6 ans · Hors port";
  }else if(low && price && ref && ref>price && ref===cents(low[1]) && show){
    before=m.prix_origine;
    note=money(ref-price)+" de moins que le prix le plus bas des 30 jours précédents. "+note;
    const bowls=text.match(/([\d,]+) litre de capacité.*?préparer (trois bols de \d+ ml)/);
    if(bowls)hint=`Sa cuve de ${bowls[1]} L permet de préparer ${bowls[2]}.`;
  }
  if (reviewed === false) show = false;
  return {photo,merchant,title,hint,note,action,show,internal,primaryOffer,before};
}
