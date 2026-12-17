"use client";

import {loadAmazonOffer as loadSharedOffer} from "@/lib/amazon-offer-client";
import Image from "next/image";
import { useEffect, useState } from "react";

export type AmazonOffer = {
  image?: string | null;
  title?: string | null;
  price?: string | null;
};

const offerCache = new Map<string, AmazonOffer>();
const pendingOffers = new Map<string, Promise<AmazonOffer>>();
const forcedAmazonImages: Record<string, string> = {
  // Visuel officiel renvoyé par l'API Amazon le 26 août 2026.
  // Secours immédiat si le chargement dynamique est retardé sur cette fiche.
  B0DM679R7F: "https://m.media-amazon.com/images/I/41COEJVKdbL._SL500_.jpg",
  B0F3WXJ9F8: "https://m.media-amazon.com/images/I/519DNAusbLL._SL500_.jpg",
  B0FQPH1JVT: "https://m.media-amazon.com/images/I/41TAu2X9gsL._SL500_.jpg",
};

const GENERIC_FALLBACKS = new Set([
  "/images/articles/_placeholder-bonsplansmania.png",
  "/images/articles/_placeholder-bonsplansmania-beige.png",
  "/images/placeholder.svg",
]);

export function loadAmazonOffer(asin: string): Promise<AmazonOffer> {
  const key = asin.toUpperCase();
  const cached = offerCache.get(key);
  if (cached) return Promise.resolve(cached);

  const pending = pendingOffers.get(key);
  if (pending) return pending;

  const request = loadSharedOffer(key)
    .then(offer => {
      if (!offer) throw new Error("Amazon image unavailable");
      return offer;
    })
    .then((offer) => {
      offerCache.set(key, offer);
      return offer;
    })
    .finally(() => pendingOffers.delete(key));

  pendingOffers.set(key, request);
  return request;
}

type Props = {
  asin?: string;
  fallbackSrc: string;
  alt: string;
  sizes: string;
  priority?: boolean;
  objectFit?: "cover" | "contain";
  padding?: string;
};

export default function AmazonProductImage({
  asin,
  fallbackSrc,
  alt,
  sizes,
  priority = false,
  objectFit = "cover",
  padding,
}: Props) {
  const [failedSrc,setFailedSrc]=useState("");
  const [offer, setOffer] = useState<AmazonOffer | null>(() => {
    if (!asin) return null;
    const key = asin.toUpperCase();
    return offerCache.get(key) ?? (forcedAmazonImages[key] ? { image: forcedAmazonImages[key] } : null);
  });
  const [settledAsin, setSettledAsin] = useState<string | null>(null);

  useEffect(() => {
    if (!asin) return;
    let active = true;
    loadAmazonOffer(asin)
      .then((nextOffer) => {
        if (active) {
          setOffer(nextOffer);
          setSettledAsin(asin.toUpperCase());
        }
      })
      .catch(() => {
        // L'image éditoriale reste affichée si Amazon ne répond pas.
        if (active) setSettledAsin(asin.toUpperCase());
      });
    return () => {
      active = false;
    };
  }, [asin]);

  if (offer?.image) {
    return (
      // L'URL vient de l'API Amazon et n'est jamais enregistrée sur le site.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={offer.image}
        alt={offer.title || alt}
        loading={priority ? "eager" : "lazy"}
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "contain", padding: padding || "8px" }}
      />
    );
  }

  // Pour les produits Amazon, ne jamais faire apparaître l'ancien visuel rose
  // pendant que la photo officielle est récupérée par l'API. Un fond neutre
  // occupe brièvement l'espace et évite tout flash de l'image générique.
  const requestSettled = !asin || settledAsin === asin.toUpperCase() || Boolean(offer?.image);

  if (asin && GENERIC_FALLBACKS.has(fallbackSrc) && !requestSettled) {
    return (
      <div
        aria-label={alt}
        role="img"
        style={{
          position: "absolute",
          inset: 0,
          background: "linear-gradient(135deg, #fff 0%, #faf8f4 100%)",
        }}
      />
    );
  }

  if (failedSrc===fallbackSrc && fallbackSrc) return <span style={{position:"absolute",inset:0,display:"grid",placeItems:"center",padding:24,textAlign:"center",background:"#f8f2ed",color:"#79243b"}}>{alt || "Découvrir la fiche"}</span>;
  return (
    <Image
      onError={()=>setFailedSrc(fallbackSrc)}
      src={fallbackSrc}
      alt={alt}
      fill
      style={{ objectFit, padding }}
      sizes={sizes}
      priority={priority}
      loading={priority ? undefined : "lazy"}
    />
  );
}
