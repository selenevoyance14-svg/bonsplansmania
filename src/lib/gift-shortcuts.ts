import { INTERESTS, RECIPIENTS } from "./gift-engine";
import { normalizeGiftText } from "./gift-shopping";
export const GIFT_CAPS = [10, 20, 30, 50] as const;
export const GIFT_RECIPIENTS = ["Femme", "Homme", "Bébé", "Enfant", "Adolescent"] as const;
const brands = ["Adopt","Clarins","LEGO","Nuxe","Rituals","L’Occitane","VTech","Disney","Mustela","Ninja","Caudalie","Prozis"];

export function giftShortcut(params: URLSearchParams) {
  const raw = params.get("moins") || params.get("max") || "";
  const cents = /^\d{1,6}(?:[.]\d{1,2})?$/.test(raw) ? Math.round(Number(raw)*100) : 0;
  const recipient = RECIPIENTS.find(r => r === params.get("pour")) || "";
  const years = params.get("age") || "";
  const age = /^(?:[0-9]|1[0-7])$/.test(years) ? years : "";
  const brand = brands.find(b=>b===params.get("marque"));
  const interests = INTERESTS.filter(i=>params.getAll("theme").includes(i));
  const audience = ["Femme","Homme"].find(a=>params.get("public")===a);
  if ((!cents && !recipient && !age && !brand && !interests.length) || params.has("univers")) return null;
  return { recipient, age, budget: cents ? ((cents - Number(params.has("moins")))/100).toFixed(2) : "",
    ...(brand ? {brands:[brand]} : {}), ...(interests.length ? {interests} : {}), ...(audience ? {audience} : {}) };
}

export function giftSearchLink(query: string) {
  const text = normalizeGiftText(query);
  const has = (s:string)=>(" "+text+" ").includes(" "+normalizeGiftText(s)+" ");
  const params = new URLSearchParams();
  const cap = text.match(/\b(moins de|sous|max(?:imum)?|jusqu a|budget) (\d{1,6}(?:[.,]\d{1,2})?)\s*(?:€|euros?\b)/);
  if (cap) params.set(["moins de","sous"].includes(cap[1])?"moins":"max",cap[2].replace(",","."));
  const age = text.match(/\b(\d+) ans?\b/)?.[1];
  if (age && +age>17) return null;
  if (age) params.set("age",age);
  const brand = brands.find(has);
  if (brand) params.set("marque",brand);
  const recipient = RECIPIENTS.find(has) || (has("secret santa") ? "Collègue" : has("fille") || has("garcon") ? (Number(age)>=13?"Adolescent":"Enfant") : "");
  if (recipient) params.set("pour",recipient);
  if (has("fille") || has("garcon")) params.set("public",has("fille")?"Femme":"Homme");
  for (const i of INTERESTS) if (i!==recipient && (has(i) || (i==="Jouets" && has("jouet")))) params.append("theme",i);
  if (!brand && !recipient && !params.has("theme") && !/\bcadeaux?\b/.test(text)) return null;
  return "/idees-cadeaux" + (params.size ? "?" + params.toString() : "");
}
