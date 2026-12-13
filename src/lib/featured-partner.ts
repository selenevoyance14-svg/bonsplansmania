export type FeaturedPartnerConfig = {
  active: boolean;
  id: string;
  brandName: string;
  merchant: string;
  logo: string;
  amount: string;
  title: string;
  conditions: string;
  startsAt: string;
  endsAt: string;
  primaryCtaHref: string;
  promoCode?: string;
};

// Une campagne à la fois. Renseigner les dates ISO avec fuseau et un alias
// /go/ existant. Ne passer active à true qu’après validation commerciale.
export const FEATURED_PARTNER: FeaturedPartnerConfig = {
  active: true,
  id: "carrefour-magie20-premieres-commandes-decembre-2026",
  brandName: "Carrefour",
  merchant: "carrefour",
  logo: "",
  amount: "− 20 €",
  title: "dès 80 € de courses",
  conditions: "1ʳᵉ commande en Drive, livraison à domicile ou Express. Hors frais, sacs consignés, Maison & Loisirs et Marketplace. Non cumulable.",
  startsAt: "2026-11-30T00:00:00+01:00",
  endsAt: "2026-12-31T23:59:59+01:00",
  primaryCtaHref: "/go/code-promo-carrefour-carrefour-magie20-premieres-commandes-decembre-2026",
  promoCode: "MAGIE20",
};

export function isFeaturedPartnerActive(p: FeaturedPartnerConfig, date: Date): boolean {
  return p.active && [p.id,p.brandName,p.merchant,p.amount,p.title,p.conditions].every(v=>!!v.trim())
    && /^\/go\/[\w.-]+$/.test(p.primaryCtaHref) && !p.primaryCtaHref.includes("..")
    && (p.merchant==="carrefour" || /^\/images\/[\w./-]+\.(png|jpe?g|webp)$/i.test(p.logo))
    && Date.parse(p.startsAt)<=date.getTime() && date.getTime()<=Date.parse(p.endsAt);
}

type Destination = {url:string;startsAt?:string;endsAt?:string};
export function coversCampaign(p:FeaturedPartnerConfig, entry?:Destination){
  if (!entry || !/^https:\/\//.test(entry.url) || !URL.canParse(entry.url)) return false;
  return (!entry.startsAt || Date.parse(entry.startsAt)<=Date.parse(p.startsAt))
      && (!entry.endsAt || Date.parse(entry.endsAt)>=Date.parse(p.endsAt));
}
