"use client";
import { measurementAllowed } from "@/lib/gift-metrics";

import Image from "next/image";
import { useEffect, useState,  } from "react";
import "./coupon.css";
import {
  isFeaturedPartnerActive,
  type FeaturedPartnerConfig,
} from "@/lib/featured-partner";

type CopyStatus = "idle" | "copied" | "error";

async function copyText(text: string): Promise<boolean> {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Le repli ci-dessous couvre notamment les contextes non sécurisés.
    }
  }

  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();

  try {
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    textarea.remove();
  }
}

export default function FeaturedPartner({
  partner,
  initiallyActive,
}: {
  partner: FeaturedPartnerConfig;
  initiallyActive: boolean;
}) {
  const [demo,setDemo] = useState(false);
  useEffect(()=>{
    if (process.env.NODE_ENV==="development" && ["localhost","127.0.0.1"].includes(location.hostname))
      setDemo(new URLSearchParams(location.search).get("apercu")==="coupon");
  },[]);
  const [isActive, setIsActive] = useState(initiallyActive);
  const [copyStatus, setCopyStatus] = useState<CopyStatus>("idle");

  useEffect(() => {
    const refreshVisibility = () => {
      setIsActive(isFeaturedPartnerActive(partner, new Date()));
    };

    refreshVisibility();
    const interval = window.setInterval(refreshVisibility, 60_000);
    return () => window.clearInterval(interval);
  }, [partner]);

  useEffect(() => {
    if (copyStatus === "idle") return;
    const timeout = window.setTimeout(() => setCopyStatus("idle"), 2_500);
    return () => window.clearTimeout(timeout);
  }, [copyStatus]);

  if (!isActive && !demo) return null;
  const valid = () => !demo && isFeaturedPartnerActive(partner,new Date());
  const c = demo ? {...partner, merchant:"carrefour",brandName:"Carrefour",amount:"− 20 €",title:"dès 80 € de courses",promoCode:""} : partner;

  const handleCopy = async () => {
    if(!valid() || !partner.promoCode) return;
    const copied = await copyText(partner.promoCode);
    setCopyStatus(copied ? "copied" : "error");

    if (copied && measurementAllowed() && typeof window.gtag === "function") {
      window.gtag("event", "promo_code_copy", {
        merchant: partner.merchant,
        promo_code: partner.promoCode,
        click_location: "homepage_featured_partner",
      });
    }
  };

  const label = <>Voir l’offre <span aria-hidden="true">→</span></>;
  return <div className="bpm-slot">
    {demo && <div className="sr-only">Aperçu local · Exemple uniquement, offre inactive</div>}
    <section className="bpm-ticket" aria-label={`Offre partenaire ${c.brandName}`}>
      <div className="bpm-brand">{c.merchant==="carrefour" ? <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 16" aria-hidden="true"><g fill="none" fillRule="evenodd"><path fill="#FD0202" d="M6.785.093.514 6.529C.2 6.812 0 7.143 0 7.616c0 .472.2.805.514 1.089l6.27 6.434c.042.044.08.062.113.062.06 0 .1-.059.099-.125l-.055-.125c-1.472-1.94-2.544-4.166-2.544-7.311 0-3.148 1.072-5.417 2.544-7.359a.189.189 0 0 0 .055-.124c.001-.069-.039-.124-.099-.124-.033 0-.071.017-.112.06"/><path fill="#1E5BC6" d="M11.971 0C9.407 0 8.405 3.594 8.405 7.877c0 4.286 1.002 7.83 3.566 7.83 1.54 0 2.85-.891 2.856-1.623a.614.614 0 0 0-.198-.448c-.73-.696-1.015-1.393-1.017-2.007-.005-1.174 1.024-2.048 1.973-2.048 1.305 0 2.074 1.013 2.074 2.327 0 1.244-.536 2.28-1.119 3.11l-.033.105c0 .065.04.118.098.118.034 0 .075-.018.12-.063l6.552-6.263c.327-.278.536-.601.536-1.06 0-.46-.21-.784-.536-1.06L16.725.53c-.045-.043-.086-.062-.12-.062-.06 0-.098.053-.098.118l.033.106c.583.828 1.119 1.866 1.119 3.109 0 1.312-.77 2.327-2.074 2.327-.949 0-1.978-.874-1.973-2.047.002-.614.287-1.311 1.017-2.008a.614.614 0 0 0 .198-.448C14.822.892 13.51 0 11.97 0"/></g></svg> : <Image src={c.logo} alt="" width={100} height={64}/>}<span>{c.brandName}</span></div>
      <div className={c.amount.length>6?"bpm-amount long":"bpm-amount"}>{c.amount}</div>
      <div className="bpm-copy">
        <span className="bpm-label">Offre partenaire</span>
        <h2 className="bpm-title">{c.title}</h2>
        <p className="bpm-terms">{demo ? <>1<sup>re</sup> commande en Drive ou en livraison</> : c.conditions}</p>
        {!demo && <p className="bpm-terms bpm-validity">Du {displayDate(c.startsAt)} au {displayDate(c.endsAt)}</p>}
        {c.promoCode && <div><button type="button" onClick={handleCopy}>Copier {c.promoCode}</button> <span role="status">{copyStatus==="copied"?"Code copié":copyStatus==="error"?"Copiez le code manuellement":""}</span></div>}
      </div>
      <div className="bpm-stub">{demo ?
        <button type="button" className="bpm-cta" aria-disabled="true" title="Exemple sans lien commercial">{label}</button> :
        <a className="bpm-cta" href={c.primaryCtaHref} target="_blank" rel="nofollow sponsored noopener"
          data-affiliate-position="homepage_featured_partner" data-affiliate-merchant={c.merchant}
          data-affiliate-offer={c.promoCode || c.id} data-campaign-id={c.id}
          onClick={e=>{if(!valid()){e.preventDefault();setIsActive(false)}}}>{label}</a>}</div>
    </section>
  </div>;
}

function displayDate(value:string){
  return new Date(value).toLocaleString("fr-FR",{dateStyle:"short",timeStyle:"short",timeZone:"Europe/Paris"});
}
