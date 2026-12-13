/** Only catalogue identifiers and coarse facets. Never raw searches, names, ages or list content. */
export type GiftMetric = { event: 'gift_search' | 'gift_search_empty' | 'gift_collection' | 'gift_affiliate_click'; dimension: string; count: number };
export const GIFT_METRICS_KEY = 'bpm-gift-metrics-consent-v1';
export const CLICK_KEY="bpm-commerce-measurement-v1";
export function measurementAllowed() {
  try {
    return localStorage.getItem(CLICK_KEY)==="yes" && navigator.doNotTrack!=="1" && !(navigator as Navigator & {globalPrivacyControl?:boolean}).globalPrivacyControl;
  } catch {return false;}
}
export function trackGift(event: string, detail: Record<string, string | number> = {}) {
  try {
    if (localStorage.getItem(GIFT_METRICS_KEY) !== 'yes' || navigator.doNotTrack === '1' || (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl) return;
    const allowed = new Set(['brand','interest','budget_band','occasion','collection_id','product','result_band','has_unknown_words','source']);
    const safe = Object.fromEntries(Object.entries(detail).filter(([key]) => allowed.has(key)).map(([key,value]) => [key, String(value).slice(0, 100)]));
    window.gtag?.('event', 'gift_' + event, safe);
  } catch { /* Optional statistics must never break shopping or storage. */ }
}
export function searchFacets(profile: { brands: string[]; interests: string[]; budget: string; occasion: string }, results: number, unknownWords: boolean) {
  const budget = Number(profile.budget);
  return { brand: profile.brands.slice(0, 3).join(' / ') || 'aucune', interest: profile.interests.slice(0, 3).join(' / ') || 'aucun', occasion: profile.occasion, budget_band: profile.budget ? budget <= 10 ? '0-10' : budget <= 30 ? '10-30' : budget <= 50 ? '30-50' : '50+' : 'libre', result_band: results === 0 ? '0' : results < 6 ? '1-5' : '6+', has_unknown_words: unknownWords ? 1 : 0 };
}
/** Import an aggregated GA4 export in JSON; disallow arbitrary fields or personal queries. */
export function readGiftMetrics(text: string): { start: string; end: string; rows: GiftMetric[] } {
  const data = JSON.parse(text);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data.start) || !/^\d{4}-\d{2}-\d{2}$/.test(data.end) || data.start > data.end || !Array.isArray(data.rows) || data.rows.length > 2000) throw new Error('Format attendu : dates start/end et rows agrégées.');
  const events = ['gift_search','gift_search_empty','gift_collection','gift_affiliate_click'];
  const rows = data.rows.map((r: GiftMetric) => {
    if (!events.includes(r.event) || !Number.isSafeInteger(r.count) || r.count < 0 || typeof r.dimension !== 'string' || !/^[\p{L}\p{N} :€&’'.,/()_+\-]{1,100}$/u.test(r.dimension)) throw new Error('Lignes statistiques invalides. Importer uniquement des compteurs agrégés par facette ou collection.');
    return { event: r.event, dimension: r.dimension, count: r.count };
  });
  return { start: data.start, end: data.end, rows };
}
