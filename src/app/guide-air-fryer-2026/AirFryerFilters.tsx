"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { type AirFryerGuideProduct } from "@/lib/air-fryer-guide-2026";
import styles from "./page.module.css";

import { useAmazonOffer } from "@/lib/amazon-offer-client";
import { snapshot } from "@/lib/deal-model";
import { useClock } from "@/app/components/DealPilot";

export function GuidePrice({ item }: { item: AirFryerGuideProduct }) {
  const primary = useAmazonOffer(item.asin);
  const fallback = useAmazonOffer(primary && primary.inStock !== true ? item.asin : undefined, true);
  const live = fallback?.condition === "New" ? fallback : primary;
  const now = useClock();
  const offer = item.asin
    ? snapshot(item.asin, live, Math.max(now, live?.receivedAt ?? 0), live?.condition === "New" && live.availabilityType === "LEADTIME" ? "dispatch" : false)
    : undefined;
  const price = item.asin
    ? offer?.price
      ? (offer.price / 100).toFixed(2).replace(".", ",") + " €"
      : undefined
    : item.price;
  const date = item.asin
    ? offer?.checked
      ? new Date(offer.checked).toLocaleDateString("fr-FR", {
          timeZone: "Europe/Paris",
        })
      : undefined
    : item.checkedAt;
  return (
    <div>
      <strong className={styles.price}>
        {price ||
          (offer?.available === false ? "Aucun prix automatique" : "Prix à vérifier")}
      </strong>
      {price && offer?.before && offer.price && offer.before > offer.price ? (
        <small style={{display:"block"}}>Référence Amazon <del>{(offer.before / 100).toFixed(2).replace(".", ",")} €</del> · économie de {((offer.before - offer.price) / 100).toFixed(2).replace(".", ",")} € (−{Math.round(100 * (offer.before - offer.price) / offer.before)} %)</small>
      ) : null}
      {price && date && (
        <small className={styles.checked} style={{ display: "block" }}>
          Relevé le {date}{offer?.dispatch && <><br />{offer.dispatch}</>}
        </small>
      )}
    </div>
  );
}

export default function AirFryerFilters({
  catalog,
}: {
  catalog: AirFryerGuideProduct[];
}) {
  const [brand, setBrand] = useState("all");
  const [type, setType] = useState("all");
  const sort = (items: string[]) =>
    [...new Set(items)].sort((a, b) => a.localeCompare(b, "fr"));
  const brands = useMemo(
    () => sort(catalog.map((item) => item.brand)),
    [catalog],
  );
  const types = useMemo(
    () => sort(catalog.flatMap((item) => item.types)),
    [catalog],
  );
  const source =
    brand === "all" && type === "all"
      ? catalog.filter((item) => item.featured)
      : catalog;
  const products = source.filter(
    (item) =>
      (brand === "all" || item.brand === brand) &&
      (type === "all" || item.types.includes(type)),
  );
  return (
    <>
      <div className={styles.filters}>
        <div>
          <label htmlFor="air-brand">Marque</label>
          <select
            id="air-brand"
            value={brand}
            onChange={(e) => setBrand(e.target.value)}
          >
            <option value="all">Toutes les marques</option>
            {brands.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="air-type">Format</label>
          <select
            id="air-type"
            value={type}
            onChange={(e) => setType(e.target.value)}
          >
            <option value="all">Tous les formats</option>
            {types.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </div>
        <span>
          {products.length} modèle{products.length > 1 ? "s" : ""}
        </span>
      </div>
      <div className={styles.grid}>
        {products.map((item) => (
          <article className={styles.card} key={`${item.brand}-${item.name}`}>
            <Link href={item.articleHref} className={styles.imageLink}>
              <img src={item.image} alt={item.imageAlt} loading="lazy" />
            </Link>
            <div className={styles.cardBody}>
              <p className={styles.brand}>{item.brand}</p>
              <h3>{item.name}</h3>
              <div className={styles.badges}>
                <span>{item.capacity}</span>
                {item.types.map((value) => (
                  <span key={value}>{value}</span>
                ))}
              </div>
              <GuidePrice item={item} />
              <p>
                {item.household} · {item.programs}
              </p>
              <div className={styles.actions}>
                <Link href={item.articleHref}>Lire la fiche</Link>
                <a
                  href={item.merchantHref}
                  target="_blank"
                  rel="nofollow sponsored noopener"
                >
                  Vérifier l’offre
                </a>
              </div>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
