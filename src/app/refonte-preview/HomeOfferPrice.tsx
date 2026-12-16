"use client";

import { useAmazonOffer } from "@/lib/amazon-offer-client";
import { withoutAmount } from "@/lib/article-commerce";
import { cardOffer } from "@/lib/card-offer";


import styles from "./refonte.module.css";

export default function HomeOfferPrice({ deal,asin, price, originalPrice, referenceLabel, title, mode, hideReferencePriceInTitle }: {
  deal?: import("@/lib/deal-model").Deal; asin?: string; price?: string; originalPrice?: string; referenceLabel?: string; title?: string; mode: "title" | "price"; hideReferencePriceInTitle?: boolean;
}) {
  const live = useAmazonOffer(asin);
  if(deal?.kind==="single"){
    const o=cardOffer({amazonAsin:asin,deal,title:title||"",slug:"",category:"bon-plan"},live)
    return mode==="title"?<>{title}</>:<><strong>{o.unavailable?"Indisponible":o.now||"Vérifier le prix"}</strong><small>{o.labelledReference}</small></>
  }
  if (live?.inStock === false) return mode === "price" ? <small>Indisponible sur Amazon</small> : <>{withoutAmount(title || "")}</>;
  const offer = cardOffer({
    title: title || "", slug: "", category: "bon-plan", price,
    prix_origine: originalPrice, referenceLabel, hideReferencePriceInTitle,
  }, live);
  if (mode === "title") return <>{offer.title}</>;
  const {now, was, savings} = offer;
  return <>
    <strong>{now || price || (asin ? "Voir le prix sur Amazon" : "Voir le bon plan")}</strong>
    {offer.labelledReference && <small className={styles.referenceLabel}>{offer.labelledReference}</small>}
    {was && <span className={styles.priceComparison}><del>{was}</del>{savings && <span>{savings}</span>}</span>}
  </>;
}
