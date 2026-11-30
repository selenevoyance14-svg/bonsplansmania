import type { Gift } from './gift-engine';
import { giftText } from './gift-relevance';
/** Re-rank an already eligible set. Never relax recipient, price or freshness constraints. */
export function diverseGifts(items: Gift[], limit = items.length): Gift[] {
  const remaining = [...new Map(items.map(g => [g.id, g])).values()];
  const result: Gift[] = [];
  const family = (g: Gift) => giftText(g).replace(/\b\d+\b/g, '').split(' ').filter(w => w.length > 3).slice(0, 6);
  const productType = (g: Gift) => {const text=giftText(g);return ['calendrier','parfum|eau de toilette','coffret|box beaute','collier|bracelet|bijou','poupee','peluche','ecouteur|casque','poele|casserole','cafetiere|expresso','puzzle'].find(t=>new RegExp(t).test(text)) || '';};
  const types = new Map(remaining.map(g=>[g.id,productType(g)]));
  const families = new Map(remaining.map(g => [g.id, family(g)]));
  while (remaining.length && result.length < Math.min(limit, 18)) {
    let best = 0, bestScore = Infinity;
    remaining.forEach((g, i) => {
      const words = families.get(g.id)!;
      const similar = result.filter(x => { const other = families.get(x.id)!; return words.length >= 3 && words.filter(w => other.includes(w)).length >= Math.min(words.length, other.length) * .65; }).length;
      const score = i * .25 + result.filter(x => x.merchant === g.merchant).length * 4 + result.filter(x => x.brand === g.brand).length * 6 + result.filter(x => x.interests[0] === g.interests[0]).length * 3 + similar * 18 + (types.get(g.id) ? result.filter(x=>types.get(x.id)===types.get(g.id)).length*9 : 0);
      if (score < bestScore) { best = i; bestScore = score; }
    });
    result.push(remaining.splice(best, 1)[0]);
  }
  return [...result, ...remaining].slice(0, limit);
}
export const counted = (n: number, word: string, plural = word + 's') => `${n} ${n === 1 ? word : plural}`;
