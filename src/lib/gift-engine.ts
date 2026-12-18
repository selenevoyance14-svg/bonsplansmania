import { reviewDue } from './gift-freshness';
import { giftPotential, giftText } from './gift-relevance';
/** Shared, browser-safe recommendation rules. Prices are observations, never stock guarantees. */
export type GiftInterest = 'Beauté' | 'Jouets' | 'Bébé' | 'Gaming' | 'High-tech' | 'Mode' | 'Maison' | 'Cuisine' | 'Gourmandises' | 'Sport' | 'Bien-être' | 'Loisirs créatifs' | 'Jardin' | 'Animaux' | 'Lecture' | 'Expériences';
export const INTERESTS: GiftInterest[] = ['Beauté', 'Jouets', 'Bébé', 'Gaming', 'High-tech', 'Mode', 'Maison', 'Cuisine', 'Gourmandises', 'Sport', 'Bien-être', 'Loisirs créatifs', 'Jardin', 'Animaux', 'Lecture', 'Expériences'];
export const RECIPIENTS = ['Femme', 'Homme', 'Bébé', 'Enfant', 'Adolescent', 'Maman', 'Papa', 'Grands-parents', 'Partenaire', 'Ami', 'Collègue', 'Toute ma liste de cadeaux'];
export const OCCASIONS = ['Pour faire plaisir', 'Secret Santa', 'Maîtresse et ATSEM', 'Noël', 'Anniversaire', 'Saint-Valentin', 'Fête des Mères', 'Fête des Pères', 'Naissance', 'Fête des grands-mères', 'Mariage', 'Crémaillère', 'Remerciement'];
export type Gift = {
    choice?: import('./gift-relevance').GiftChoice;
    asin?: string;
    liveUntil?: number;
    tags?: string[];
    id: string;
    title: string;
    description: string;
    image: string;
    alt: string;
    brand: string;
    merchant: string;
    href: string;
    go: string;
    price: number | null;
    reference: number | null;
    referenceKind: string | null;
    checked: string | null;
    published: string;
    ends?: string;
    interests: GiftInterest[];
    minAge: number | null;
    adultOnly: boolean;
    audiences: string[];
    occasions: string[];
};
export type GiftProfile = {
    ageMonths?: string;
    allowPractical?: boolean;
    allowChildToys?: boolean;
    audience?: string;
    recipient: string;
    age: string;
    budget: string;
    interests: string[];
    brands: string[];
    occasion: string;
    sort: string;
};
export const emptyProfile: GiftProfile = { recipient: '', age: '', budget: '', interests: [], brands: [], occasion: 'Pour faire plaisir', sort: 'pertinence' };
export const euro = (n: number) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(n);
export function amount(value: unknown): number | null { if (typeof value !== 'string' || /dès|\d\s*€?\s*(?:à|[-–])\s*\d|a partir|à partir|mois|abonn|cagnott|rembours|après|lot de.*€/i.test(value))
    return null; const m = value.replace(/[\u00a0\u202f]/g, ' ').match(/(?:^|\s)(\d[\d ]*(?:[.,]\d{1,2})?)\s*€/); if (!m)
    return null; const n = Number(m[1].replace(/ /g, '').replace(',', '.')); return Number.isFinite(n) && n > 0 ? n : null; }
export function fresh(g: Gift, now = Date.now()) { return Boolean((!g.asin || (g.liveUntil || 0) > now) && g.checked && g.checked <= new Date(now).toISOString().slice(0, 10) && reviewDue(g.checked, g.merchant, g.ends) >= now); }
export function savings(g: Gift, now = Date.now()) { return fresh(g, now) && g.price !== null && g.reference !== null && g.referenceKind && g.reference > g.price ? Math.round((g.reference - g.price) * 100) / 100 : 0; }
export function eligible(g: Gift, p: GiftProfile, now = Date.now()) {
    if (g.choice === 'exclude' || !fresh(g, now))
        return false;
    if (!p.allowPractical && giftPotential(g) < 30) return false;
    const explicit = p.interests.length || p.brands.length || p.allowPractical;
    const product = giftText({...g,description:'',tags:[]});
    if (!explicit && !g.choice && /\b(moto electrique|trottinette electrique|correcteur|fond de teint)\b/.test(product)) return false;
    if (!explicit && !g.choice && p.occasion==='Secret Santa' && /\b(parfum|maquillage|mascara|levres|douche|mains 10|ongles|sac bandouliere|soin corps)\b/.test(product)) return false;
    if (p.occasion === 'Naissance' && !(g.minAge === 0 && g.interests.some(i=>i==='Bébé'||i==='Jouets'))) return false;
    if (['Maîtresse et ATSEM','Secret Santa','Remerciement','Crémaillère'].includes(p.occasion) && !p.recipient && !p.age && !p.ageMonths && !p.interests.length && g.interests.some(i=>i==='Jouets'||i==='Bébé')) return false;
    if (p.occasion === 'Crémaillère' && !g.interests.some(i=>['Maison','Cuisine','Gourmandises','Jardin'].includes(i))) return false;
    const audience=p.audience || (p.recipient==='Maman'?'Femme':p.recipient==='Papa'?'Homme':'') || (['Femme','Homme'].includes(p.recipient)?p.recipient:'');
    if (!explicit && !g.choice && audience==='Homme' && /maquillage|levres|mascara|nailmatic|ongles|collier argente|cosmopolitan|marie claire|sac bandouliere/.test(product)) return false;
    const opposite=audience==='Femme'?'Homme':audience==='Homme'?'Femme':'';
    if (opposite && g.audiences.includes(opposite) && !g.audiences.includes(audience)) return false;
    const months = p.ageMonths?.trim() ? Number(p.ageMonths) : null;
    if (months !== null && (!Number.isInteger(months) || months<0 || months>35)) return false;
    const age = months!==null ? months/12 : p.age.trim() === '' ? null : Number(p.age);
    if (age !== null && ((months===null && !Number.isInteger(age)) || age < 0 || age > 120))
        return false;
    const child = ['Bébé', 'Enfant', 'Adolescent'].includes(p.recipient) || (age !== null && age < 18);
    const teen = (age !== null && age >= 13 && age < 18) || (age === null && p.recipient === 'Adolescent');
    const adult = !child && (age !== null && age >= 18 || ['Femme', 'Homme', 'Maman', 'Papa', 'Grands-parents', 'Partenaire', 'Ami', 'Collègue'].includes(p.recipient));
    const childToy = g.interests.some(i => ['Jouets', 'Bébé'].includes(i)) || /\b(barbie|poupee|draisienne|hochets?|puericulture)\b/.test(giftText(g));
    if (child && age !== null && age < 3 && !childToy) return false;
    const explicitToy = p.allowChildToys || p.brands.length > 0 || p.interests.some(i => ['Jouets', 'Bébé'].includes(i));
    if (adult && childToy && !explicitToy && !(g.minAge !== null && g.minAge >= 18)) return false;
    const preschool = /prescolair|eveil|hochets?|duplo|empil formes|premiere? (?:console|jouet)|des (?:deux|trois|2|3) ans/.test(giftText(g));
    if (age!==null && age>=6 && preschool && g.minAge!==null && g.minAge<3 && !p.allowChildToys) return false;
    if (teen && (preschool || (childToy && g.minAge !== null && g.minAge < 6))) return false;
    if (((age !== null && age >= 6) || (age === null && p.recipient==='Enfant')) && childToy && g.minAge !== null && g.minAge < 2 && !p.allowChildToys) return false;
    const teenGeneral = age === null && teen && !childToy && g.minAge === null && g.interests.some(i => ['Mode','Lecture','Gaming','High-tech'].includes(i) || (i === 'Loisirs créatifs' && !g.interests.includes('Jouets')));
    if (child && (g.adultOnly || (g.minAge === null && !teenGeneral) || (g.minAge !== null && g.minAge > (age ?? (p.recipient === 'Bébé' ? 0 : p.recipient === 'Enfant' ? 7 : 15)))))
        return false;
    if (p.budget === '100+' && (g.price === null || g.price <= 100))
        return false;
    if (p.budget && p.budget !== '100+') {
        const b = Number(p.budget);
        if (!Number.isFinite(b) || b <= 0 || g.price === null || g.price > b)
            return false;
    }
    if (p.brands.length && !p.brands.some(b=>b.toLowerCase()===g.brand.toLowerCase()))
        return false;
    if (p.interests.length && !p.interests.some(i => g.interests.includes(i as GiftInterest)))
        return false;
    if (p.recipient === 'Bébé' && !g.interests.includes('Bébé') && !g.interests.includes('Jouets'))
        return false;
    return true;
}
export function reasons(g: Gift, p: GiftProfile): string[] { const r: string[] = []; const interests = g.interests.filter(i => p.interests.includes(i)); if (interests.length)
    r.push(`Pour son intérêt pour ${interests.join(' et ').toLocaleLowerCase('fr-FR')}`); if (p.brands.includes(g.brand))
    r.push(`Une marque choisie : ${g.brand}`); if (p.budget === '100+')
    r.push('Pour un budget supérieur à 100 €, hors livraison'); if (p.budget && p.budget !== '100+' && g.price !== null)
    r.push(`Dans votre budget de ${euro(Number(p.budget))}, hors livraison`); if (g.minAge !== null && ['Bébé', 'Enfant', 'Adolescent'].includes(p.recipient))
    r.push(`Âge minimum indiqué : ${g.minAge} an${g.minAge > 1 ? 's' : ''}`); if (p.occasion !== 'Pour faire plaisir' && g.occasions.includes(p.occasion))
    r.push(`Son thème correspond à ${p.occasion}`); if (p.recipient && g.audiences.includes(p.recipient))
    r.push(`Classé pour ${p.recipient.toLowerCase()} d’après la fiche`); return r.length ? r : [`Une idée ${g.interests[0]?.toLowerCase() || 'cadeau'} issue de nos articles récents`]; }
export function recommend(gifts: Gift[], p: GiftProfile, now = Date.now()) { const score = (g: Gift) => giftPotential(g) / 4 +
    (['Homme','Papa'].includes(p.recipient) && !p.interests.length && g.interests.some(i=>['Gourmandises','Maison','High-tech','Expériences'].includes(i)) ? 14 : 0) +
    (['Femme','Maman'].includes(p.recipient) && !p.interests.length && g.interests.some(i=>['Beauté','Maison','Mode'].includes(i)) ? 8 : 0) + (g.choice==='favorite'?45:0) +
    (['Maîtresse et ATSEM','Remerciement','Secret Santa'].includes(p.occasion) && g.interests.some(i=>['Gourmandises','Loisirs créatifs','Maison'].includes(i)) ? 18 : 0) +
    (p.age && g.minAge !== null && Number(p.age)-g.minAge <= 2 ? 10 : 0) + g.interests.filter(i => p.interests.includes(i)).length * 12 + (g.audiences.includes(p.recipient) ? 20 : 0) + (g.occasions.includes(p.occasion) ? 15 : 0) + (Number(p.age) >= 13 && g.minAge !== null && g.minAge < 8 && g.interests.includes('Jouets') ? -35 : 0); return gifts.filter(g => eligible(g, p, now)).sort((a, b) => p.sort === 'prix' ? (a.price ?? Infinity) - (b.price ?? Infinity) : p.sort === 'remise' ? savings(b, now) - savings(a, now) : p.sort === 'nouveautes' ? b.published.localeCompare(a.published) : score(b) - score(a) || (b.checked || '').localeCompare(a.checked || '')); }
export type SavedGift = {
    giftId: string;
    title: string;
    image: string;
    href: string;
    estimate: number | null;
    reference: number | null;
    checked: string | null;
    selected: boolean;
    bought: boolean;
    spent: number | null;
};
export type GiftPerson = {
    id: string;
    name: string;
    budget: number;
    items: SavedGift[];
};
export type GiftList = {
    version: 1;
    people: GiftPerson[];
};
export const initialList: GiftList = { version: 1, people: [] };
export function giftImageAllowed(src: string) {
    return /^(?:\/images\/|https:\/\/(?:media\.e\.leclerc|media\.carrefour\.fr|m\.media-amazon\.com)\/)/.test(src) && !/\.svg\b/i.test(src);
}
export function readList(text: string | null): GiftList { try {
    const x = JSON.parse(text || 'null');
    if (x?.version !== 1 || !Array.isArray(x.people))
        return initialList;
    const seen = new Set<string>();
    const people: GiftPerson[] = [];
    for (const p of x.people.slice(0, 50)) {
        if (!p || typeof p.id !== 'string' || seen.has(p.id) || typeof p.name !== 'string' || !Number.isFinite(p.budget) || p.budget < 0 || !Array.isArray(p.items))
            continue;
        seen.add(p.id);
        const ids = new Set();
        const items: SavedGift[] = [];
        for (const i of p.items.slice(0, 50)) {
            if (!i || typeof i.giftId !== 'string' || ids.has(i.giftId) || typeof i.title !== 'string' || typeof i.href !== 'string' || !i.href.startsWith('/article/') || typeof i.image !== 'string' || (!giftImageAllowed(i.image) && !(i.image === '' && i.giftId.startsWith('guide-'))))
                continue;
            ids.add(i.giftId);
            const valid = (n: unknown) => typeof n === 'number' && Number.isFinite(n) && n >= 0;
            items.push({ giftId: i.giftId, title: i.title.slice(0, 300), image: i.image, href: i.href, estimate: valid(i.estimate) ? i.estimate : null, reference: valid(i.reference) ? i.reference : null, checked: typeof i.checked === 'string' ? i.checked : null, selected: i.selected === true || i.bought === true, bought: i.bought === true, spent: valid(i.spent) ? i.spent : null });
        }
        people.push({ id: p.id, name: p.name.slice(0, 80), budget: Math.min(p.budget, 1000000), items });
    }
    return { version: 1, people };
}
catch {
    return initialList;
} }
export function totals(list: GiftList) { const chosen = list.people.flatMap(p => p.items.filter(i => i.selected)); const money = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100; return { budget: money(list.people.reduce((n, p) => n + p.budget, 0)), planned: money(chosen.reduce((n, i) => n + (i.estimate ?? 0), 0)), spent: money(chosen.filter(i => i.bought).reduce((n, i) => n + (i.spent ?? 0), 0)), remaining: chosen.filter(i => !i.bought).length, unknown: chosen.filter(i => i.estimate === null).length, missingSpent: chosen.filter(i => i.bought && i.spent === null).length }; }

export function giftReason(g:Gift,p:GiftProfile) {
 const interest=g.interests.find(i=>p.interests.includes(i));
 if (interest) return 'Pour sa passion « '+interest+' »'+(p.brands.includes(g.brand)?', avec '+g.brand:'')+'.';
 if (p.occasion==='Naissance') return 'Une idée utilisable dès la naissance selon la fiche.';
 if (g.minAge!==null && (p.age||p.ageMonths||['Enfant','Bébé'].includes(p.recipient))) return g.minAge===0?'Convient dès la naissance selon la fiche.':'Âge minimum indiqué de '+(g.minAge<2?Math.round(g.minAge*12)+' mois':g.minAge+' ans')+', compatible avec l’âge choisi.';
 const t=giftText(g);
 if (p.occasion==='Secret Santa') return 'Une petite surprise pour le tirage au sort'+(p.budget && p.budget!=='100+'?' dans la limite fixée, hors port.':'.');
 if (p.occasion==='Maîtresse et ATSEM') return 'Une attention de fin d’année à accompagner d’un mot de la classe.';
 if (p.occasion==='Crémaillère') return 'Pour partager un moment ou décorer son nouveau chez-soi.';
 if (p.occasion==='Remerciement') return 'Une attention à accompagner de quelques mots de remerciement.';
 if (p.brands.includes(g.brand)) return 'Une idée de '+g.brand+', parmi vos marques préférées.';
 if (/kusmi|palais des thes/.test(t)) return 'Pour quelqu’un qui aime prendre le temps d’une pause thé.';
 if (g.interests.includes('Beauté') && /parfum/.test(t)) return 'À offrir si vous connaissez les notes que cette personne aime porter.';
 if (g.id.startsWith('selection-') && g.description) return g.description.split(/(?<=[.!?]) /)[0];
 if (g.interests.includes('Jouets')) return 'Pour partager un moment de jeu en famille.';
 return 'Une idée '+g.interests[0].toLowerCase()+(p.recipient?' pour '+(({Maman:'votre maman',Papa:'votre papa',Femme:'elle',Homme:'lui'} as Record<string,string>)[p.recipient] || 'votre proche'):'')+'.';
}
