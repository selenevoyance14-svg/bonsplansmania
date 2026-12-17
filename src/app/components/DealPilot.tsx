"use client";
import { useState, useEffect } from "react";

import {
  type Deal,
  money,
  saving,


  snapshot,
} from "@/lib/deal-model";
import { useAmazonOffer } from "@/lib/amazon-offer-client";
import Image from "next/image";
import AmazonProductImage from "./AmazonProductImage";
import s from "./offers.module.css";
export const go = (alias: string) => ({
  href: "/go/" + alias,
  rel: "nofollow sponsored noopener",
  target: "_blank",
  "data-affiliate-position": "offer_card",
});
export function useClock() {
  const [now, set] = useState(0);
  useEffect(() => {
    const tick = () => set(Date.now());
    tick();
    const id = setInterval(tick, 30000);
    window.addEventListener("focus", tick);
    return () => {
      clearInterval(id);
      window.removeEventListener("focus", tick);
    };
  }, []);
  return now;
}
export function Price({
  price,
  before,
  basis,
}: {
  price?: number;
  before?: number;
  basis: string;
}) {
  const delta = saving(price, before);
  return (
    <div className={s.price}>
      {price ? money(price) : "Prix à vérifier"}
      {delta && before ? (
        <>
          <em>
            {money(delta.difference)} de moins · {delta.percent} %
          </em>
          <small>
            {basis} · {money(before)}
          </small>
        </>
      ) : null}
    </div>
  );
}
type Props = {
  heading?: import("@/lib/amazon-heading").AmazonHeading;
  initial: number;
  deal?: Deal;
  merchantTip?: string;
  terms?: string;
  shipping?: string;
  seller?: string;
  children?: React.ReactNode;
  title: string;
  description: string;
  image: string;
  alt: string;
  asin?: string;
  alias: string;
  merchant: string;
};
const date = (v: string) =>
  new Date(v).toLocaleString("fr-FR", {
    timeZone: "Europe/Paris",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  });
export default function DealPilot({
  heading,
  merchantTip, terms, shipping, seller, children,
  initial,
  deal,
  title,
  description,
  image,
  alt,
  asin,
  alias,
  merchant,
}: Props) {
  const now = useClock() || initial;
  const live = useAmazonOffer(children ? undefined : asin);

  const tip = (deal?.tip || merchantTip) && (
    <aside className={s.tip}>
      <strong>Le conseil de Nathalie</strong> {deal?.tip || merchantTip}
    </aside>
  );
  if (deal || heading) {
    const o = snapshot(asin || "", live, Math.max(now, live?.receivedAt ?? 0), deal ? deal.showObservedPrice : true);
    return (
      <div className={heading ? s.wrap+" "+s.amazon : s.wrap}>
        <section className={s.hero}>
          <div className={s.pic}>
            {asin ? (
              <AmazonProductImage
                asin={asin}
                fallbackSrc={image}
                alt={alt}
                objectFit="contain"
                padding="8px"
                sizes="(max-width:760px) 90vw, 420px"
                priority
              />
            ) : <Image src={image} alt={alt} fill style={{objectFit:"contain"}} sizes="(max-width:760px) 90vw, 420px" priority />}
          </div>
          <div className={s.info}>
            {heading ? <header className={s.heading}>
              <b className={s.shop}>{merchant}</b>
              <h1>{heading.title}</h1>
              {heading.detail && <span className={s.detail}>{heading.detail}</span>}
            </header> : <>
            <b>
              {merchant} · {deal?.reference}
            </b>
            <h1>{title}</h1>
            <p>{description}</p></>}
            {heading?.intro && <p>{heading.intro}</p>}
            <div aria-live="polite">
              {terms && <small>{terms}</small>}
              {seller && <small>{seller}</small>}
              {children ?? (o?.available === false ? (
                <strong>Indisponible chez {merchant}</strong>
              ) : (
                <>
                  {o?.price && o.available == null && <small>Prix relevé · {o.dispatch || "Disponibilité non confirmée"}</small>}
                  <Price
                    price={o?.price}
                    before={o?.before}
                    basis={deal?.basis || "Prix de référence Amazon"}
                  />
                  <small>
                    {o?.available && "En stock · "}
                    {o?.checked
                      ? "Contrôlé le " + date(o.checked) + " · Paris"
                      : "Contrôle en attente ou à revoir"}
                  </small>
                  <a {...go(alias)} className={s.cta}>
                    {o?.price ? "Voir sur " + merchant : "Vérifier le prix"} ↗
                  </a>
                </>
              ))}
              {o?.available !== false && <small>
                {deal?.digital ? "Téléchargement numérique · Sans frais de port" :
                  shipping || "Port à vérifier selon votre adresse et votre compte."}
              </small>}
            </div>
          </div>
        </section>
        {tip}
      </div>
    );
  }
}
