import { diverseGifts } from './gift-diversity';
import { giftPotential } from './gift-relevance';
import { emptyProfile, recommend, savings, type Gift } from './gift-engine';
export function season(now: number) {
  const month = new Date(now).getUTCMonth() + 1;
  if (month === 12 || month === 11) return { title: 'Des surprises à glisser sous le sapin', occasion: 'Noël' };
  if (month === 2) return { title: 'De petites attentions à partager', occasion: 'Saint-Valentin' };
  if (month === 5) return { title: 'Une attention pour la fête des Mères', occasion: 'Fête des Mères' };
  if (month === 6) return { title: 'Des idées pour la fête des Pères', occasion: 'Fête des Pères' };
  return { title: 'Une belle idée, même sans occasion', occasion: 'Anniversaire' };
}
export function discovery(gifts: Gift[], now: number) {
  const live = recommend(gifts, emptyProfile, now);
  const latest = [...live].sort((a,b) => b.published.localeCompare(a.published) || a.id.localeCompare(b.id));
  const counts = new Map<string, number>();
  for (const g of latest.filter(g => Date.parse(g.published) <= now && now - Date.parse(g.published) <= 30 * 86400000 && g.brand !== 'Autres marques')) counts.set(g.brand, (counts.get(g.brand) || 0) + 1);
  const brands = [...new Set(live.map(g => g.brand))].filter(b => b !== 'Autres marques').sort((a,b) => (counts.get(b)||0)-(counts.get(a)||0) || a.localeCompare(b,'fr'));
  const trend = brands.filter(b => counts.has(b)).flatMap(b => latest.filter(g => g.brand === b).slice(0,1));
  const deals = live.filter(g => savings(g,now)>0).sort((a,b) => giftPotential(b)-giftPotential(a) || savings(b,now)/b.reference! - savings(a,now)/a.reference! || savings(b,now)-savings(a,now));
  return { live, latest: diverseGifts(latest), brands, counts, trend: diverseGifts(trend), deals: diverseGifts(deals) };
}
export const below = (gifts: Gift[], cap: number) => gifts.filter(g => g.price !== null && g.price < cap);
