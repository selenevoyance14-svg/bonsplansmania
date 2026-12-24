import { createHash } from "node:crypto";
import { getMerchantName } from "./merchant";
import { classifyProductRecord } from "./admin-product-deals";
import { isEffectivelyExpired, type ArticleMeta } from "./articles";
import { dailyDestination } from "../../functions/lib/daily-destination";
import { TYPES, isOutsideAmazon, noticeAfter, supportsScan, type TriageOffer } from "./offer-triage";

export function triageItem(m:ArticleMeta, raw:Record<string,unknown>, body:string):TriageOffer|undefined {
  const inferred = getMerchantName(m.affiliateUrl);
  if(!Object.hasOwn(TYPES,m.category) || m.archiveOnly || m.evergreen || !m.published || isEffectivelyExpired(m) || !isOutsideAmazon(m,inferred)) return;
  const merchant = m.merchant || inferred || "À identifier";
  const date = m.updated || m.date;
  const link = /^https?:\/\//i.test(m.affiliateUrl||"") ? m.affiliateAlias || m.slug : undefined;
  const count = new Set(Array.from(body.matchAll(/\/go\/([a-z0-9-]+)/g), match=>match[1])).size;
  const product = classifyProductRecord({...raw,category:m.category,merchant:merchant==="À identifier"?undefined:merchant,commercialDestinations:count}).product;
  const multi=!!m.affiliateLinks?.length || count>1 || ["guide","selection","comparatif"].includes(String(raw.contentType));
  const price = m.price||"";
  const approved = !!link && !!dailyDestination(m.slug,m.affiliateUrl||"") && !multi && (!m.affiliateAlias||m.affiliateAlias===m.slug);
  return {slug:m.slug,title:m.title,merchant,category:m.category,price,updated:date,publishedAt:m.date,endDate:m.endDate,
    link, image:m.image?.startsWith("/images/")?m.image:undefined,multi,
    threshold:noticeAfter(m.category,date),canScan:supportsScan(m.title,m.category,price,product,approved),
    version:createHash("sha256").update(JSON.stringify([merchant,m.title,m.category,price,date,m.endDate,m.affiliateUrl,m.affiliateLinks,body])).digest("hex").slice(0,20)};
}
