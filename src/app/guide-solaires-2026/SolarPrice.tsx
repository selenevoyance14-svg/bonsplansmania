"use client";

import { useEffect, useRef, useState } from "react";
import { useAmazonOffer } from "@/lib/amazon-offer-client";
import type { SolarGuideProduct } from "@/lib/solar-guide-2026";
import styles from "./page.module.css";

const date = new Intl.DateTimeFormat("fr-FR", {
  dateStyle: "short", timeStyle: "short", timeZone: "Europe/Paris",
});

export default function SolarPrice({ item }: { item: SolarGuideProduct }) {
  const placeholder = useRef<HTMLSpanElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const element = placeholder.current;
    if (!element) return;
    if (!window.IntersectionObserver) return setVisible(true);
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setVisible(true);
        observer.disconnect();
      }
    }, { rootMargin: "300px" });
    observer.observe(element);
    return () => observer.disconnect();
  }, [item.asin]);
  const offer = useAmazonOffer(visible ? item.asin : undefined);
  if (item.asin && !visible) return <span ref={placeholder}>Prix à vérifier sur Amazon</span>;
  if (item.asin) {
    const time = Date.parse(offer?.checkedAt || "");
    const age = Date.now() - time;
    const valid = offer?.asin === item.asin && age >= 0 && age < 21600000;
    if (valid && offer.inStock === false) return <strong>Indisponible sur Amazon</strong>;
    if (!valid || !offer.price || !/^\d+[,.]\d{2}\s*€$/.test(offer.price) || !/[1-9]/.test(offer.price))
      return <strong>Prix à vérifier sur Amazon</strong>;
    return <div><strong className={styles.price}>{offer.price}</strong>
      <div className={styles.checked}>Amazon · {date.format(time)}{offer.inStock ? " · En stock au relevé" : ""}</div>
    </div>;
  }
  return <div><strong className={styles.price}>{item.price || "Prix à vérifier"}</strong>
    {item.referencePrice && <div>Référence : {item.referencePrice}<br />{item.savings}</div>}
    <div className={styles.checked}>{item.checkedAt && <>Relevé le {item.checkedAt}<br /></>}{item.conditions}</div>
  </div>;
}
