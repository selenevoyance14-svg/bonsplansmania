import { getAllArticles } from './articles';
import { offerHasEnded, parisDay } from './deal-archive';
import { guideRows } from './gift-guide-rows';
import { productName } from './gift-details';

// Grouped editorial articles stay outside price, age and availability results.
export function giftGuides(today = new Date()) {
  const day = parisDay(today);
  const recent = new Date(Date.parse(day) - 30 * 86400000).toISOString().slice(0,10);
  return getAllArticles().flatMap(({ meta, content }) => {
    if (!meta.published || meta.expired || meta.noindex || meta.archiveOnly || offerHasEnded(meta.endDate,today)) return [];
    if (!['guide','selection','bon-plan'].includes(meta.category) || meta.date.slice(0,10)<recent || meta.date.slice(0,10)>day) return [];
    if (!/cadeau|noel|secret-santa|offrir|selection-beaute/.test(meta.slug) || /concours|test-gratuit|black-friday|cyber-monday/.test(meta.slug)) return [];
    if (/noel|secret-santa/.test(meta.slug) && !/-(11-\d\d|12-(0\d|1\d|2[0-5]))$/.test(day)) return [];
    const image = /^\/images\/.+\.(jpg|jpeg|png|webp|avif)$/i.test(meta.image) ? meta.image : '';
    if (new Set(Array.from(content.matchAll(/(?:\(|href=["'])\/go\/([\w.-]+)/gi), m=>m[1])).size < 2) return [];
    const title = productName(meta.title).replace(/\s+(?:à|dès|moins de)\s+\d+.*€.*$/iu,'').replace(/,?\s+à\s+\d+\s+ou\s+\d+.*$/i,'');
    if (!title || /€|\d+\s*%/.test(title)) return [];
    return [{title, image, rows:guideRows(meta.slug,meta.date.slice(0,10),content,meta.tags,meta.endDate), href:'/article/'+meta.slug, date:meta.date.slice(0,10), ends:meta.endDate}];
  }).slice(0,12);
}
