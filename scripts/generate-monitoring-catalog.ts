import { offerHasEnded } from "../src/lib/deal-archive";
import { reviewPolicy } from "../src/lib/gift-freshness";
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

const contentDir = path.join(process.cwd(), "content");
const outputPath = path.join(process.cwd(), "public", "monitoring-catalog.json");
const categories = new Set(["bon-plan", "bon-plan-beaute", "box-beaute", "code-promo"]);

function amazonAsin(value: string): string | undefined {
  const match = value.match(/(?:\/dp\/|\/gp\/product\/|[?&](?:asin|ASIN)=)([A-Z0-9]{10})/i);
  return match?.[1]?.toUpperCase();
}

function files(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? files(full) : entry.name.endsWith(".mdx") ? [full] : [];
  });
}

const rows = files(contentDir).flatMap<{slug:string;url:string;merchant:string;reviewHours:number;amazonAsin?:string;price?:string}>((file) => {
  const { data } = matter(fs.readFileSync(file, "utf8"));
  if (data.category === "concours") {
    if (!data.published || data.expired || data.archiveOnly || offerHasEnded(data.endDate) || /awin1\.com|metaffiliation|amazon\.|affilae|kwanko/i.test(data.affiliateUrl || "") || !/^https?:\/\//i.test(data.affiliateUrl || "")) return [];
    const slug = String(data.slug || path.basename(file, ".mdx"));
    return [{ slug, url: "https://bonsplansmania.fr/go/" + (data.affiliateAlias || slug), merchant: "Concours", reviewHours: 24, amazonAsin: undefined, price: undefined }];
  }
  if (!data.published || data.expired || !categories.has(String(data.category)) || !data.affiliateUrl) return [];
  const url = String(data.affiliateUrl);
  let destination = url;
  try { for (let i=0;i<3;i++) { const parsed = new URL(destination); const nested = ['ued','redir','url','lp'].map(k=>parsed.searchParams.get(k)).find(Boolean); if(!nested)break; destination=nested; } } catch { /* Use the original merchant if malformed. */ }
  const merchant = String(data.merchant || (data.tags || [])[0] || 'Autre');
  return [{
    slug: String(data.slug || path.basename(file, ".mdx")),
    url,
    merchant,
    reviewHours: reviewPolicy(destination + " " + merchant).hours,
    amazonAsin: amazonAsin(url),
    price: typeof data.price === "string" ? data.price : undefined,
  }];
});

fs.writeFileSync(outputPath, JSON.stringify(rows));
console.log(`[monitoring] ${rows.length} liens écrits dans public/monitoring-catalog.json`);
