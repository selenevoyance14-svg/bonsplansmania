/** Editorial review targets, not promises of stock or live prices. Shared with the existing monitor. */
export const GIFT_REVIEW_POLICIES = [
  { merchants: ['amazon'], hours: 24, reason: 'Prix et vendeurs très variables' },
  { merchants: ['cdiscount', 'carrefour', 'darty', 'boulanger', 'leclerc', 'prozis', 'sport-outlet'], hours: 48, reason: 'Promotions courtes et disponibilité variable' },
  { merchants: ['blissim', 'glowria', 'prescription', 'biotyfull', 'lookfantastic', 'adopt', 'adidas', 'jd sports'], hours: 72, reason: 'Sélections promotionnelles à revoir fréquemment' },
  { merchants: ['clarins', 'nuxe', 'rituals', 'caudalie', 'baija', 'occitane'], hours: 168, reason: 'Boutiques de marque : revue hebdomadaire' },
] as const;
export function reviewPolicy(merchant: string) {
  const key = merchant.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  return GIFT_REVIEW_POLICIES.find(p => p.merchants.some(m => key.includes(m))) || { hours: 120, reason: 'Marchand non classé : revue à cinq jours' };
}
export function reviewDue(checked: string | null, merchant: string, ends?: string): number {
  const observed = checked ? Date.parse(checked.length === 10 ? checked + 'T00:00:00+01:00' : checked) : NaN;
  const expiry = ends ? Date.parse(ends + 'T23:59:59+01:00') : Infinity;
  return Number.isFinite(observed) ? Math.min(observed + reviewPolicy(merchant).hours * 3600000, expiry) : 0;
}
