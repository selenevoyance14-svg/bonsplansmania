import { ContestReview } from "@/app/components/Contests";
import { isParticipation } from "@/lib/offer-closure";
import { triageItem } from "@/lib/triage-catalogue";
import type { TriageOffer } from "@/lib/offer-triage";
import { createHash } from "node:crypto";
import { merchantDestination } from "../../../../functions/lib/merchant-destination";
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { classifyProductRecord } from "@/lib/admin-product-deals";
import type { Metadata } from "next";
import { expiresSoon, getAllArticles, getAllPublishedArticles, isEffectivelyExpired } from "@/lib/articles";
import DealsCockpit, { type CockpitDeal, type CockpitSummary } from "./DealsCockpit";

export const metadata: Metadata = {
  title: "Cockpit des bons plans",
  robots: { index: false, follow: false, noarchive: true },
};

const DEAL_CATEGORIES = new Set(["bon-plan", "bon-plan-beaute", "box-beaute", "code-promo"]);
export default function DealsAdministrationPage() {
  // Local fixture mode is deliberately unavailable in production builds.
  if (process.env.NODE_ENV === "development" && process.env.BPM_ADMIN_PREVIEW_FIXTURES) {
    const fixture = JSON.parse(fs.readFileSync(process.env.BPM_ADMIN_PREVIEW_FIXTURES, "utf8")) as { deals: CockpitDeal[]; now: string };
    return <DealsCockpit initialDeals={fixture.deals} summary={{ totalActive: fixture.deals.filter((deal) => !deal.expired).length, totalCodes: 0, totalArchived: fixture.deals.filter((deal) => deal.expired).length, displayed: fixture.deals.length }} initialNow={fixture.now} preview />;
  }
  const activeArticles = getAllArticles().filter((article) => DEAL_CATEGORIES.has(article.meta.category));
  const publishedArticles = getAllPublishedArticles().filter(({meta}) =>
    DEAL_CATEGORIES.has(meta.category) || ((isParticipation(meta.category) || meta.category === "calendrier-avent")
      && !meta.archiveOnly && (!isEffectivelyExpired(meta) || meta.expired)));
  const homepageSlugs = new Set(activeArticles.slice(0, 15).map(({ meta }) => meta.slug));

  const triage: TriageOffer[] = [];
  const deals: CockpitDeal[] = publishedArticles.map(({ meta }) => {
    const original = fs.readFileSync(path.join(process.cwd(), "content", `${meta.slug}.mdx`), "utf8");
    const source = matter(original);
    const raw = source.data;
    const offer = triageItem(meta, raw, source.content);
    if (offer) triage.push(offer);
    const commercialDestinations = new Set([...source.content.matchAll(/\/go\/([a-z0-9-]+)/g)].map((match) => match[1])).size;
    const calendarProduct = meta.category === "calendrier-avent" && raw.advent?.year >= 2027 && raw.advent?.offers?.length === 1;
    const classification = classifyProductRecord({ ...raw, category: calendarProduct ? "bon-plan" : meta.category, merchant: raw.merchant, commercialDestinations });
    const missingLink = !meta.affiliateUrl || meta.affiliateUrl === "#";
    const missingImage = (!meta.image || meta.image.includes("placeholder")) && !meta.amazonAsin;
    const missingPrice = !isParticipation(meta.category) && !meta.price && !meta.amazonAsin && meta.category !== "code-promo";
    const amazonPriceToCheck = Boolean(meta.amazonAsin && !meta.price);
    const status: CockpitDeal["status"] = missingLink
      ? "missing-link"
      : missingImage
        ? "missing-image"
        : missingPrice
          ? "missing-price"
          : amazonPriceToCheck
            ? "price-check"
          : expiresSoon(meta)
            ? "expiring"
            : "ok";

    return {
      slug: meta.slug,
      endVersion: createHash("sha256").update(original).digest("hex").slice(0,24),
      archiveReason: typeof raw.archiveReason === "string" ? raw.archiveReason : undefined,
      title: meta.title,
      merchant: typeof raw.merchant === "string" && raw.merchant.trim() ? raw.merchant.trim() : "Marchand à renseigner",
      productRecord: classification.product,
      metadataIssue: classification.issue,
      publishedAt: meta.date,
      activeRecord: !meta.archiveOnly,
      category: meta.category,
      price: meta.price || (meta.amazonAsin ? "Prix Amazon en direct" : "Non renseigné"),
      updated: meta.updated || meta.date,
      image: meta.image,
      status,
      onHomepage: homepageSlugs.has(meta.slug),
      priceReview: !meta.amazonAsin && !isEffectivelyExpired(meta) ? meta.priceReview : undefined,
      amazonAsin: meta.amazonAsin,
      affiliateAlias: meta.affiliateAlias,
      hasLink: !missingLink && /^https?:\/\//i.test(meta.affiliateUrl || ""),
      ...(classification.product && !meta.amazonAsin && typeof raw.affiliateUrl === "string" ? {
        destinationId: createHash("sha256").update(raw.affiliateUrl).digest("hex").slice(0, 16),
        canRead: Boolean(merchantDestination(raw.affiliateUrl)),
      } : {}),
      endDate: meta.endDate,
      expired: Boolean(meta.expired || meta.archiveOnly),
      offerEndConfirmed: meta.offerEndConfirmed,
      offerEndReason: meta.offerEndReason,
      offerEndSource: meta.offerEndSource,
    };
  });

  const summary: CockpitSummary = {
    totalActive: deals.filter(d=>!d.expired).length,
    totalCodes: activeArticles.filter(({ meta }) => meta.category === "code-promo").length,
    totalArchived: deals.filter(d=>d.expired).length,
    displayed: deals.length,
  };

  const review = getAllArticles().filter(({meta})=>meta.campaign && !meta.campaign.closed && !meta.campaign.end)
  const games=getAllPublishedArticles().flatMap(({meta})=>{
    const x=meta.contest
    if(!x)return []
    return [{slug:x.slug,name:x.name,end:x.end,closed:x.closed,alert:!/^https?:\/\/[^/ ]+\.[^/ ]+/i.test(meta.affiliateUrl||""),review:!x.org||x.local===true||!x.modes.length||!x.end?.includes("T")}]
  })
  return <><ContestReview items={games}/><details style={{padding:16,background:"#fff9f4",color:"#802741"}}><summary>Tests gratuits · clôture à vérifier ({review.length})</summary>
    {review.map(({meta})=><p key={meta.slug}><a href={"/article/"+meta.slug}>{meta.title}</a> · {meta.date}</p>)}
  </details><DealsCockpit initialDeals={deals} triage={triage} summary={summary} initialNow={new Date().toISOString()} /></>;
}
