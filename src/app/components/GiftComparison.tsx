"use client";

import Image from "next/image";
import { useState } from "react";
import { saving } from "@/lib/deal-model";
import { useAmazonOffer } from "@/lib/amazon-offer-client";
import { extractPriceAmount } from "@/lib/price";
import { delivered, type GuideProduct, type ProductGuide } from "@/lib/product-guide";
import css from "./GiftComparison.module.css";

const euro = (n: number) => (n / 100).toFixed(2).replace(".", ",") + " €";
const link = (alias: string) => ({ href: "/go/" + alias, target: "_blank", rel: "nofollow sponsored noopener" });

function Product({ item, guide, withPort, expired }: {
  item: GuideProduct; guide: ProductGuide; withPort: boolean; expired: boolean;
}) {
  const [index, select] = useState(0);
  const offer = item.offers[index];
  const live = useAmazonOffer(expired ? undefined : offer?.asin);
  const amount = extractPriceAmount(live?.price ?? undefined);
  const price = amount ? Math.round(amount * 100) : offer?.cents;
  const { quantity, portion, budget } = guide;
  const total = delivered(price, offer?.shipping, quantity);
  const visible = withPort ? total : price;
  const stock = live?.inStock ?? offer?.available;
  const available = !expired && offer && stock !== false;
  const localPrice = offer?.localPrice === true && !offer.asin && stock == null;
  const showPrice = visible != null && (stock === true || localPrice);
  const volume = item.volumeMl;
  const [failedPhoto, setFailedPhoto] = useState("");
  const fallback = item.fallbackPhoto && failedPhoto === item.photo;
  const image = item.photo && <Image src={fallback ? item.fallbackPhoto! : item.photo}
    alt={fallback ? item.fallbackAlt || "" : item.alt || item.name} width={280} height={174}
    onError={item.fallbackPhoto && !fallback ? () => setFailedPhoto(item.photo) : undefined} />;
  const reference = !amount && offer?.basis ? offer.reference : undefined;
  const compareReference = guide.livePriceComparison === true && !offer?.asin;
  const difference = saving(price, reference);
  return <section className={css.card}>
    {image && (available ? <a className={css.photo} {...link(offer.alias)}>{image}</a> : <div className={css.photo}>{image}</div>)}
    <div>
      <span className={css.label}>{item.brand} <em>{item.format}</em></span>
      <h2>{item.name}</h2>
      <p>{item.advice}</p>
    </div>
    <div className={css.buy}>
      {item.offers.length > 1 && <div className={css.shops} role="group" aria-label={"Marchand pour " + item.name}>
        {item.offers.map((o,i) => <button key={o.alias} type="button" aria-pressed={i===index} onClick={()=>select(i)}>{o.merchant}</button>)}
      </div>}
      {available ? <>
        <div aria-live="polite">
          {showPrice ? <><b>{euro(visible)}</b> <small>{withPort ? "Port compris" : "Hors livraison"}</small></> : "Prix à vérifier"}
          {showPrice && volume != null && volume > 0 && <div><small>
            {euro(Math.round(visible * 100 / volume))} les 100 ml{localPrice ? " · prix local indicatif" : ""}
          </small></div>}
        </div>
        {compareReference && price != null && stock === true && <div aria-label="Comparaison des prix">
          {difference && reference ? <>
            <small>{offer.basis} : <del>{euro(reference)}</del></small><br />
            <small>{euro(difference.difference)} d’économie (−{difference.percent} %)</small>
          </> : <small>Prix de référence non communiqué</small>}
        </div>}
        <a className={css.cta} {...link(offer.alias)}>{price == null || stock == null ? "Vérifier le prix" : "Voir"} chez {offer.merchant} ↗</a>
        {offer.shipping == null && <small>Port à vérifier</small>}
        <details>
          <summary>{quantity > 1 ? "Pour " + quantity + " cadeaux" : "Le détail du budget"}</summary>
          {!compareReference && stock === true && reference != null && price != null && reference > price &&
          <small>{offer.basis} {euro(reference)} · économie de {euro(reference-price)} (−{Math.round(100*(reference-price)/reference)} %)</small>}
          {stock === true && total != null && price != null && offer.shipping != null && <p>{quantity} × {euro(price)} + {euro(offer.shipping)} de port = <strong>{euro(total)}</strong>{quantity > 1 && <> soit {euro(Math.round(total/quantity))} par cadeau</>}.</p>}
          {portion && portion.capacity > 0 && price != null && <p>{portion.label} · {euro(Math.round(price * portion.count / portion.capacity))} hors port.</p>}
          {stock === true && budget != null && total != null && <p>Budget de {euro(budget)} · {total > budget ? "dépassement de " : "reste "}{euro(Math.abs(budget-total))}.</p>}
          {stock === true && item.detail && <p>{item.detail}</p>}
          {offer.checked && <small>Relevé du {offer.checked.split("-").reverse().join("/")}</small>}
        </details>
      </> : (expired || offer?.available === false || live?.inStock === false) ? <small>Indisponible au relevé</small> : null}
    </div>
  </section>;
}

function UsageRow({ item }: { item: GuideProduct }) {
  const coffee = item.consumable!;
  const machine = item.offers[0];
  const live = useAmazonOffer(coffee.asin);
  const appliance = useAmazonOffer(machine?.asin);
  const packPrice = coffee.asin ? extractPriceAmount(live?.price ?? undefined) : undefined;
  const cents = coffee.asin ? (packPrice && live?.inStock === true ? Math.round(packPrice * 100) : undefined) : coffee.cents;
  const amount = extractPriceAmount(appliance?.price ?? undefined);
  const machinePrice = machine?.asin ? (amount && appliance?.inStock === true ? Math.round(amount * 100) : undefined) : machine?.cents;
  const cost = (cups: number) => cents ? euro(Math.round(cups * coffee.dose * cents / coffee.pack)) : "À vérifier";
  const packs = Math.ceil(730 * coffee.dose / coffee.pack);
  return <tr>
    <td>{live?.inStock === false ? coffee.name : <a {...link(coffee.alias)}>{coffee.name}</a>}
      <br />{cents ? euro(cents) : "Prix à vérifier"} · {coffee.asin ? "1 capsule" : coffee.dose + " g"} par café</td>
    <td>{cost(60)}</td><td>{cost(730)}</td>
    <td>{packs} lots{cents ? " · " + euro(packs * cents) : ""}</td>
    <td>{machinePrice && cents ? euro(machinePrice + packs * cents) : "À vérifier"}</td>
  </tr>;
}

export default function GiftComparison({ guide, expired }: { guide: ProductGuide; expired: boolean }) {
  const [withPort, toggle] = useState(false);
  const compare = guide.presentation === "comparatif" && guide.quantity === 1 && !expired &&
    guide.products.every(p => p.offers.length && p.offers.every(o => delivered(o.cents,o.shipping) != null));
  return <div className={css.guide}>
    <div className={css.bar}>
      <span className={css.label}>{guide.label || (guide.products.length + " produits")}</span>
      {compare ? <div role="group" aria-label="Prix affichés">
        <button type="button" aria-pressed={!withPort} onClick={()=>toggle(false)}>{guide.unit} {guide.unit === "Boîte" ? "seule" : "seul"}</button>
        <button type="button" aria-pressed={withPort} onClick={()=>toggle(true)}>Port compris</button>
      </div> : <small>Prix à l’unité, hors livraison</small>}
    </div>
    <div className={css.grid}>
      {guide.products.map(item => <Product key={item.id} item={item} guide={guide} withPort={compare && withPort} expired={expired} />)}
    </div>
    {!expired && guide.products.every(p => p.consumable && p.consumable.pack > 0 && p.consumable.dose > 0) && <>
      <h2>Deux cafés par jour, combien ça coûte ?</h2>
      <div style={{overflowX:"auto"}} tabIndex={0} role="region" aria-label="Budget café hors livraison">
        <table><thead><tr><th>Café et dose</th><th>30 jours</th><th>365 jours</th><th>Lots entiers sur un an</th><th>Machine + lots</th></tr></thead>
          <tbody>{guide.products.map(item => <UsageRow key={item.id} item={item} />)}</tbody>
        </table>
      </div>
      <small>30 et 365 jours correspondent au café consommé, hors machine. La dernière colonne comprend la machine et les lots entiers, hors livraison et entretien.</small>
    </>}
    {guide.tip && <aside><strong>Le conseil de Nathalie</strong><span>{guide.tip}</span></aside>}
    {guide.note && <small>{guide.note}</small>}
  </div>;
}
