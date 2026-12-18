import { normalizedTerm } from './gift-relevance';
import { amount, type Gift } from './gift-engine';

// A displayed price that requires a successful code is not an unconditional budget match.
export function priceForBudget(value: unknown, title: string) {
  const conditions = normalizedTerm(String(value) + ' ' + title.replace(/dès\s+\d+\s*(?:ans?|mois)\b/giu, ''));
  if (/\b(si|sous condition|avec (?:le )?(?:code|coupon)|apres (?:code|coupon)|a activer|sous reserve|via (?:le )?code|a confirmer|sur la carte|cagnotte|remboursement|avec (?:la )?carte|des \d+)\b/.test(conditions)) return null;
  return amount(value);
}

// A 30-day low mentioned elsewhere in the article may differ from the crossed-out amount.
export function referenceFor(raw: unknown, body: string) {
  const price = amount(raw);
  if (price === null) return null;
  for (const row of body.replace(/\*/g, '').split('\n')) {
    const prices = [...row.matchAll(/\b(\d+(?:[.,]\d{1,2})?)\s*€/g)];
    if (prices.length !== 1 || Number(prices[0][1].replace(',', '.')) !== price) continue;
    const line = normalizedTerm(row);
    if (/\b(prix|tarif) conseille/.test(line)) return 'Prix conseillé';
    if (/plus bas.{0,45}\b(30|trente) jours/.test(line)) return 'Référence 30 jours';
    if (/\b(prix|tarif) barre/.test(line)) return 'Prix barré marchand';
    if (/ancien prix affiche/.test(line)) return 'Ancien prix affiché';
  }
  return null;
}

export function giftLabel(g: Pick<Gift, 'brand' | 'merchant'>) {
  const brand = g.brand === 'Autres marques' ? '' : g.brand;
  const shop = g.merchant === 'Marchand dans l’article' ? '' : g.merchant;
  return [brand, normalizedTerm(shop) === normalizedTerm(brand) ? '' : shop].filter(Boolean).join(' · ');
}

export function productName(title: string) {
  // Avoid repeating a price in the title or advertising a price with no current observation.
  const short = title.replace(/\s+(?:à|dès|pour|au prix de)\s+\d[\d\s.,]*\s*€.*$/iu, '')
    .replace(/\s+chez [^:]+\s*:\s*[−-]\d+\s*%.*$/u,'').trim();
  return short && short.split(/\s+/).length > 1 ? short : title.replace(/\s+à \d+(?:[,.]\d+)?\s*€/gu,'');
}

export function ageInYears(body: string): number | null {
  const text = normalizedTerm(body);
  const found = [...text.matchAll(/\b(?:des|a partir de|age minimum|age recommande)\s+(?:(?:la )?(naissance)|(\d{1,2})\s*(ans?|mois))\b/g)];
  const ages = found.map(m => m[1] ? 0 : Number(m[2]) / (m[3] === 'mois' ? 12 : 1));
  if (new Set(ages).size !== 1 || /contradictoire/.test(text)) return null;
  if (ages[0] < 3 && /moins de (trois|3) ans/.test(text)) return null;
  return ages[0];
}

export function ageLabel(years: number) {
  if (years === 0) return 'Dès la naissance';
  if (!Number.isInteger(years)) return 'Dès ' + Math.round(years * 12) + ' mois';
  return 'Dès ' + years + (years === 1 ? ' an' : ' ans');
}
