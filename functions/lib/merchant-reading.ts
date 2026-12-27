import { euros, priceCents, type MerchantReading, type Stock } from "../../src/lib/merchant-check";
import { merchantDestination } from "./merchant-destination";

type Row = Record<string, unknown>;
type Result = Omit<MerchantReading, "checkedAt">;
const manual = (message: string): Result => ({ stock: "unknown", message });
function row(v: unknown): v is Row { return !!v && typeof v === "object" && !Array.isArray(v); }
function typed(v: Row, type: string) {
  return [v["@type"]].flat().some(t => typeof t === "string" && t.split("/").pop() === type);
}
function availability(raw: unknown): Stock {
  const name = typeof raw === "string" ? raw.replace(/^https?:\/\/schema\.org\//, "") : "";
  if (name === "InStock") return "in";
  return ["OutOfStock", "SoldOut", "Discontinued"].includes(name) ? "out" : "unknown";
}

function inPeriod(offer: Row, now: Date) {
  for (const field of ["priceValidUntil", "validThrough", "validFrom"]) {
    if (!offer[field]) continue;
    const value = String(offer[field]);
    const limit = Date.parse(value.length === 10 ? value + (field === "validFrom" ? "T00:00:00Z" : "T23:59:59Z") : value);
    if (!Number.isFinite(limit) || (field === "validFrom" ? now.getTime() < limit : now.getTime() > limit)) {
      return false;
    }
  }
  return true;
}

// Surface a few named sellers or a range as context only, never as the product price.
function choices(offers: unknown[], now: Date): string {
  const aggregate = offers.find(o => row(o) && typed(o, "AggregateOffer"));
  const entries = row(aggregate) && Array.isArray(aggregate.offers) ? aggregate.offers : offers;
  const sellers: string[] = [];
  for (const o of entries) {
    if (!row(o) || !typed(o, "Offer") || !row(o.seller) || typeof o.seller.name !== "string"
      || o.priceCurrency !== "EUR" || !inPeriod(o, now) || o.validForMemberTier || o.eligibleQuantity) continue;
    const value = priceCents(o.price);
    if (!value) continue;
    sellers.push(o.seller.name.slice(0, 60) + " · " + euros(value) + (availability(o.availability) === "out" ? " (indisponible)" : ""));
    if (sellers.length === 3) break;
  }
  if (sellers.length) return "Exemples à confirmer selon le vendeur et le magasin. " + sellers.join(" / ");
  if (row(aggregate) && aggregate.priceCurrency === "EUR" && inPeriod(aggregate, now)) {
    const low = priceCents(aggregate.lowPrice), high = priceCents(aggregate.highPrice);
    if (low && high && high > low) return "De " + euros(low) + " à " + euros(high) + " selon l’offre. Vérifie le vendeur et la référence.";
  }
  return "Prix variable, conditionnel ou offre non identifiable. Compare le vendeur et la variante.";
}

export function parseProduct(html: string, now: Date): Result {
  const products: Row[] = [];
  let ambiguous = false;
  function collect(value: unknown, depth = 0) {
    if (depth > 8) { ambiguous = true; return; }
    if (Array.isArray(value)) { value.forEach(v => collect(v, depth + 1)); return; }
    if (!row(value)) return;
    if (typed(value, "ProductGroup") || typed(value, "ItemList")) ambiguous = true;
    if (typed(value, "Product")) products.push(value);
    for (const k of ["@graph", "mainEntity"]) if (value[k]) collect(value[k], depth + 1);
  }
  for (const match of html.matchAll(/<script\b[^>]*\btype\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script\s*>/gi)) {
    try { collect(JSON.parse(match[1])); } catch { /* No guessing from prose or malformed prices. */ }
  }
  if (ambiguous || products.length > 1) return manual("Plusieurs produits ou variantes. Vérifie la référence chez le marchand.");
  if (!products.length) return manual("La page ne fournit pas de fiche produit lisible. Vérifie le prix sur place.");
  const product = products[0];
  const offers = [product.offers].flat();
  const offer = offers[0];
  if (product.hasVariant || offers.length !== 1 || !row(offer) || !typed(offer, "Offer") || typed(offer, "AggregateOffer")
    || "lowPrice" in offer || "highPrice" in offer || "eligibleQuantity" in offer || "validForMemberTier" in offer) {
    return manual(choices(offers, now));
  }
  if (!inPeriod(offer, now)) return manual("La période du prix indiqué est incertaine. Vérifie les conditions sur le site.");
  const cents = offer.priceCurrency === "EUR" ? priceCents(offer.price) : undefined;
  const stock = availability(offer.availability);
  const name = typeof product.name === "string" ? product.name.replace(/\s+/g, " ").trim().slice(0, 180) : undefined;
  const seller = row(offer.seller) ? [offer.seller.name,offer.seller["@id"]] : offer.seller;
  const identity = JSON.stringify([product.sku,product.gtin,product.gtin13,product.mpn,offer.sku,seller,offer.itemCondition]);
  if (identity.length > 500) return manual("Identité du vendeur ou du produit à vérifier.");
  return { identity, product: name, priceCents: cents, stock, message: !cents ? "Prix en euros absent ou ambigu."
    : stock === "unknown" ? "Prix lu. Disponibilité à vérifier." : "Informations du marchand à confirmer." };
}

const MAX_BYTES = 2_500_000;
async function readHtml(response: Response) {
  if (!response.body) return;
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let total = 0, html = "";
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) return html + decoder.decode();
      total += value.byteLength;
      if (total > MAX_BYTES) return;
      html += decoder.decode(value, { stream: true });
    }
  } finally { await reader.cancel().catch(() => undefined); }
}

export async function inspectPage(mappedLink: string, fetcher: typeof fetch = fetch): Promise<Result> {
  const start = merchantDestination(mappedLink);
  if (!start) return manual("Lien court ou marchand non pris en charge. Ouvre la boutique pour le contrôle manuel.");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  try {
    let url = start;
    for (let hop = 0; hop <= 2; hop++) {
      const response = await fetcher(url.href, { redirect: "manual", signal: controller.signal, credentials: "omit",
        headers: { Accept: "text/html", "Accept-Language": "fr-FR,fr;q=0.9", "User-Agent": "BonsPlansManiaMonitor/1.0 (+https://bonsplansmania.fr)", "Cache-Control": "no-cache" } });
      if ([301, 302, 303, 307, 308].includes(response.status)) {
        await response.body?.cancel();
        const location = response.headers.get("location");
        const next = location ? merchantDestination(new URL(location, url).href) : undefined;
        if (!next || next.origin !== start.origin || next.pathname.replace(/\/$/, "") !== start.pathname.replace(/\/$/, "") || next.search !== start.search) break;
        url = next;
        continue;
      }
      if (response.status !== 200 || !response.headers.get("content-type")?.includes("text/html")) {
        await response.body?.cancel();
        return { ...manual("Lecture impossible (HTTP " + response.status + "). Vérifie la page dans ton navigateur."), inaccessible:true };
      }
      const html = await readHtml(response);
      if (!html) return manual("Page vide ou trop volumineuse. Vérifie-la directement.");
      return { ...parseProduct(html, new Date()), host: start.hostname };
    }
    return manual("Redirection à vérifier. Contrôle le produit de destination.");
  } catch {
    return { ...manual("Le marchand ne répond pas ou refuse la lecture. Réessaie ou ouvre sa fiche."), inaccessible:true };
  } finally { clearTimeout(timer); }
}
