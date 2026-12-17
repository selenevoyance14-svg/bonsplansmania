"use client";
import { useState, useEffect } from "react";

import {
  type Deal,
  amazonReferenceLabel,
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
function PricedTitle({title, price}: {title:string; price?:number}) {
  const amount = price ? money(price) : undefined;
  useEffect(() => {
    if (!amount) return;
    const previous = document.title;
    const priced = title + " à " + amount;
    document.title = priced;
    return () => { if (document.title === priced) document.title = previous; };
  }, [amount, title]);
  return <h1>{title}{amount && <span className={s.titlePrice}> à {amount}</span>}</h1>;
}

export function Price({
  comparisonOnly = false,
  price,
  before,
  basis,
}: {
  comparisonOnly?: boolean;
  price?: number;
  before?: number;
  basis: string;
}) {
  const delta = saving(price, before);
  if (comparisonOnly && !delta) return null;
  return (
    <div className={s.price}>
      {comparisonOnly ? null : price ? money(price) : "Prix à vérifier"}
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
function AlternateOffer({ variant }: { variant: NonNullable<Deal["alternate"]> }) {
  const live = useAmazonOffer(variant.asin);
  const now = useClock();
  const offer = snapshot(variant.asin, live, Math.max(now, live?.receivedAt ?? 0));
  return <section className={s.info} aria-live="polite">
    <strong>{variant.label}</strong>
    {offer?.available === false ? <small>Indisponible sur Amazon</small> : <>
      <Price price={offer?.price} before={offer?.before} basis="Prix de référence Amazon" />
      {offer?.checked && <small>Contrôlé le {date(offer.checked)} · Paris</small>}
      <a {...go(variant.alias)} className={s.cta}>Voir {variant.label} sur Amazon ↗</a>
    </>}
  </section>;
}
type Props = {
  priceInTitle?: boolean;
  recordedPrice?: number;
  qualifiedPrice?: RegExpMatchArray | null;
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
  heading, priceInTitle, recordedPrice, qualifiedPrice,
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
    const titlePrice = priceInTitle && !children ? o?.price : undefined;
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
              {priceInTitle && asin ? <PricedTitle title={heading.title} price={titlePrice} /> :
                <h1>{heading.title}{recordedPrice && <span className={s.titlePrice}> à {money(recordedPrice)}</span>}
                  {qualifiedPrice && <><span className={s.titlePrice}> {qualifiedPrice[1] ? "dès" : "à"} {qualifiedPrice[2]}</span>{qualifiedPrice[3]}</>}
                </h1>}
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
                  {o?.dispatch && <small>{o.dispatch}</small>}
                  <Price
                    comparisonOnly={!!titlePrice}
                    price={o?.price}
                    before={o?.before}
                    basis={amazonReferenceLabel(deal?.basis)}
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
        {deal?.alternate && <AlternateOffer variant={deal.alternate} />}
        {tip}
      </div>
    );
  }
}
