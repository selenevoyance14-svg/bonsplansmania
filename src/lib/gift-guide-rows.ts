import { amount, type Gift } from './gift-engine';
import { normalizedTerm } from './gift-relevance';

// Read only known, unambiguous comparison tables. Do not copy article HTML, a
// redemption code, a promotional claim or a merchant URL into these suggestions.
export function guideRows(slug:string, date:string, content:string, tags:string[], ends?:string): Gift[] {
  const subjects = new Set(tags.map(normalizedTerm));
  const lego = subjects.has('lego');
  const nursery = subjects.has('bebe') && subjects.has('jouets');
  const shop = subjects.has('adopt') ? 'Adopt' : subjects.has('l occitane') ? 'L’Occitane' : '';
  if (!lego && !nursery && !shop) return [];
  const stamp = new Date(date+'T12:00:00Z').toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric',timeZone:'Europe/Paris'});
  const plain = normalizedTerm(content);
  if (!plain.includes(normalizedTerm(stamp)) || !/\brelev[eé]/.test(plain)) return [];
  const out:Gift[]=[];
  let priceColumn=-1;
  let ageColumn=-1;
  for (const line of content.split('\n')) {
    if (!line.startsWith('|') || !line.trim().endsWith('|')) {priceColumn=-1;continue;}
    const cells=line.trim().slice(1,-1).split('|').map(s=>s.replace(/\*/g,'').trim());
    if (/^[-:]+$/.test(cells[0])) continue;
    const link=cells[0]?.match(/^\[([^\]]+)\]\(\/go\/([\w.-]+)\)$/);
    if (!link) {
      const headers=cells.map(normalizedTerm);
      priceColumn=headers.findIndex(x=>/^(prix|prix hors port|prix des 30 ml)$/.test(x));
      ageColumn=headers.findIndex(x=>/^(age indique|des)$/.test(x));
      continue;
    }
    if (priceColumn<1 || out.length>=12) continue;
    const priceCell=cells[priceColumn]||'';
    const price=/^\d+(?:[,.]\d{1,2})?\s*€$/.test(priceCell)?amount(priceCell):null;
    const name=link[1];
    const merchant=shop || name.match(/(?:chez |· )(Amazon|E\.Leclerc|Carrefour)$/i)?.[1];
    if (!merchant) continue;
    const age=normalizedTerm(cells[ageColumn]||'');
    const minAge=age==='naissance'?0:/^\d{1,2} (ans?|mois)$/.test(age)?Number.parseInt(age,10)/(age.endsWith('mois')?12:1):null;
    if ((nursery || lego) && minAge===null) continue;
    const title=(lego?'LEGO Creator · ':shop?shop+' · ':'')+name.replace(/\s+(chez |· )(Amazon|E\.Leclerc|Carrefour)$/i,'');
    const href='/article/'+slug;
    out.push({id:'guide-'+link[2],title,brand:lego?'LEGO':shop || 'Autres marques',merchant,href,go:href,
      checked:date,published:date,ends,price,reference:null,referenceKind:null,image:'',alt:'',
      tags:tags.filter(t=>!['amazon','carrefour','e leclerc'].includes(normalizedTerm(t))),
      description:shop==='Adopt'?'Eau de parfum 30 ml':nursery?'Jouet d’éveil pour bébé':lego?'Construction LEGO':'Soin L’Occitane',
      interests:lego?['Jouets']:nursery?['Bébé','Jouets']:['Beauté'],minAge,adultOnly:false,
      audiences:lego?['Enfant']:nursery?['Bébé']:[],occasions:subjects.has('noel')?['Noël']:[]});
  }
  return out;
}
