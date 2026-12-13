import { reviewDue } from "./gift-freshness";
import { parisDay } from "./deal-archive";
const normalize = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/’/g, "'").toLowerCase();
const months = ['janvier', 'fevrier', 'mars', 'avril', 'mai', 'juin', 'juillet', 'aout', 'septembre', 'octobre', 'novembre', 'decembre'];
/** A metadata-only edit does not refresh a price. Require an explicit dated observation in the article. */
export function observed(content: string, includeAvailability = false): string | null { const dates: string[] = []; const plain = normalize(content).replace(/\*/g, ''); const text = includeAvailability ? plain.replace(/control\w*/g, 'verifie') : plain; for (const m of text.matchAll(/(?:verifi\w*|relev\w*|consult\w*|constat\w*)[^.\n]{0,110}?(\d{1,2})\s+(janvier|fevrier|mars|avril|mai|juin|juillet|aout|septembre|octobre|novembre|decembre)\s+(20\d{2})/g)) {
    dates.push(`${m[3]}-${String(months.indexOf(m[2]) + 1).padStart(2, '0')}-${m[1].padStart(2, '0')}`);
} return dates.sort().at(-1) || null; }

export function recentObservation(content:string,merchant:string,now=new Date()){
  const checked=observed(content.replace(/\| (?:Offre|Panier Prozis) du /gi,"| Relevé du "));
  return !!checked && checked<=parisDay(now) && reviewDue(checked,merchant)>=now.getTime();
}
