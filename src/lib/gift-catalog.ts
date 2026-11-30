import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { getAllArticles, isEffectivelyExpired } from './articles';
import { amount, fresh, type Gift, type GiftInterest } from './gift-engine';
import { BRAND_DEFINITIONS, normalizeBrandTag } from './brand-directory';
const rules: [
    GiftInterest,
    RegExp
][] = [['Beauté', /beaute|parfum|maquillage|cosrx|medicube|mizon|numbuzin|dr.althea|erborian|coffret.*soin|nuxe|clarins|rituals|loccitane|l'occitane|yves rocher|caudalie|lancome/], ['Jouets', /jouet|lego|playmobil|vtech|fisher.price|barbie|poupee|peluche|play.?doh|jeu de societe/], ['Bébé', /bebe|puericulture|mustela|chicco|babymoov|avent|naissance/], ['Gaming', /gaming|playstation|nintendo|xbox|manette|jeu ps5|logitech.*volant/], ['High-tech', /high.tech|\btech\b|ecouteur|casque|enceinte|tablette|smartphone|montre connect|liseuse/], ['Mode', /\b(?:mode|bijoux?|colliers?|bracelets?|montres?|vetements?|chaussons?|bonnets?|sacoches?|echarpes?|doudounes?|joggings?|sweats?|baskets?|pantalons?|robes?|swarovski|pandora)\b/], ['Maison', /\bmaison\b|decoration|bougie|diffuseur/], ['Cuisine', /cuisine|moulinex|tefal|ninja|air.fryer|patiss|cafetiere|raclette/], ['Gourmandises', /chocolat|gourmand|miel|bonbon|amande|cafe/], ['Sport', /\bsport\b|fitness|haltere|musculation|velo|randonnee|gants mma|sac d'hydratation|metcon/], ['Bien-être', /bien.etre|massage|masque sommeil/], ['Loisirs créatifs', /loisirs.creatifs|play.?doh|aquarell|crayon|broderie|puzzle/], ['Jardin', /jardin|plante|botanicals/], ['Animaux', /\bchat\b|\bchien\b|animalerie/], ['Lecture', /\blivre\b|kindle|liseuse|lecture/], ['Expériences', /sejour|spectacle|experience|atelier|parc.*billet/]];
const normalize = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/’/g, "'").toLowerCase();
const knownBrands = ['Casio', 'Timex', 'Sony', 'Bose', 'Philips', 'Calor', 'Braun', 'HP', 'Dell', 'Acer', 'Asus', 'Lenovo', 'Google', 'Garmin', 'Polar', 'Salomon', 'Reebok', 'Converse', 'Nike', 'Under Armour', 'Lacoste', 'Tommy Hilfiger', 'Calvin Klein', 'Pandora', 'Le Creuset', 'Kinderkraft', 'Béaba', 'Stokke', 'Catit', 'Petkit', 'Feandrea', 'Scribble Snacks', 'Adidas', 'Adopt', 'Apple', 'Baïja', 'Barbie', 'Beats', 'Blissim', 'Canon', 'Clarins', 'COSRX', 'Fisher-Price', 'Hasbro', 'Huawei', 'JBL', 'LEGO', 'Logitech', 'Mattel', 'Moulinex', 'Ninja', 'Nuxe', 'Play-Doh', 'Playmobil', 'Prozis', 'Rituals', 'Samsung', 'Swarovski', 'Tefal', 'VTech', 'Xiaomi', "Yves Rocher", "L’Occitane"];
const directoryBrands = BRAND_DEFINITIONS.filter(b => !/amazon|cdiscount|darty|carrefour|leclerc|boulanger|rakuten|aliexpress|manomano|showroomprive|electro-depot/.test(b.slug));
function canonicalBrand(value: string) { return knownBrands.find(b => normalize(b) === normalize(value)) || value; }
const months = ['janvier', 'fevrier', 'mars', 'avril', 'mai', 'juin', 'juillet', 'aout', 'septembre', 'octobre', 'novembre', 'decembre'];
/** A metadata-only edit does not refresh a price. Require an explicit dated observation in the article. */
function observed(content: string, includeAvailability = false): string | null { const dates: string[] = []; const plain = normalize(content).replace(/\*/g, ''); const text = includeAvailability ? plain.replace(/control\w*/g, 'verifie') : plain; for (const m of text.matchAll(/(?:verifi\w*|relev\w*|consult\w*|constat\w*)[^.\n]{0,110}?(\d{1,2})\s+(janvier|fevrier|mars|avril|mai|juin|juillet|aout|septembre|octobre|novembre|decembre)\s+(20\d{2})/g)) {
    dates.push(`${m[3]}-${String(months.indexOf(m[2]) + 1).padStart(2, '0')}-${m[1].padStart(2, '0')}`);
} return dates.sort().at(-1) || null; }
export function getGiftCatalog(now = Date.now(), includeStale = false): {
    gifts: Gift[];
    latest: string | null;
    excluded: number;
} {
    const gifts: Gift[] = [];
    let excluded = 0;
    const seen = new Set<string>();
    for (const { meta } of getAllArticles()) {
        if (!['bon-plan', 'box-beaute', 'calendrier-avent'].includes(meta.category) || isEffectivelyExpired(meta) || meta.archiveOnly || meta.noindex || !meta.affiliateUrl) {
            excluded++;
            continue;
        }
        // Raw frontmatter is only read on the server, never expose tracking URLs to the client.
        const file = path.join(process.cwd(), 'content', meta.slug + '.mdx');
        if (!fs.existsSync(file))
            continue;
        const raw = matter(fs.readFileSync(file, 'utf8'));
        const d = raw.data;
        const text = normalize([meta.title, meta.description, ...meta.tags].join(' '));
        if (/concours|a gagner|test gratuit|candidature|\bcode promo\b|abonnement|satisfait.rembourse|100.?%.?rembourse|selection de|comparatif|bons plans.*:|complement alimentaire|huile essentielle.*gelul|glucosamine|creatine|whey|proteine|amino.pump|amino.acide|pre.workout|granions|magnesium|chardon.marie/.test(text))
            continue;
        if (/\b(?:top|comparatif|comparaison|selection)\b|(?:5|cinq|10|dix) (?:sets|coffrets|idees|casques|montres|cadeaux)/.test(normalize(meta.title))) continue;
        let destination=meta.affiliateUrl;try{for(let i=0;i<3;i++)destination=decodeURIComponent(destination);}catch{}
        if (/\/(?:landing|collections|black-friday|blackfriday)(?:\/|[?&#]|$)/i.test(destination)) continue;
        const interests = rules.filter(([, re]) => re.test(text)).map(([i]) => i);
        if (!interests.length)
            continue;
        const checked = observed(raw.content, true);
        const priceChecked = observed(raw.content);
        const key = meta.amazonAsin || meta.slug;
        if (seen.has(key))
            continue;
        const price = checked === priceChecked ? amount(d.price) : null; // Sanitized Amazon metadata deliberately remains price-less when unconfirmed.
        const rawRef = amount(d.oldPrice || d.prix_origine || d.originalPrice);
        const body = normalize(raw.content);
        const referenceKind = /prix conseille/.test(body) ? 'Prix conseillé' : /plus bas prix.*trente|plus bas.*30|plus bas.*trente/.test(body) ? 'Référence 30 jours' : /prix barre/.test(body) ? 'Prix barré marchand' : null;
        const ageMatch = body.match(/(?:des|a partir de)\s+\*{0,2}(\d{1,2})\s*ans/);
        const minAge = ageMatch ? Number(ageMatch[1]) : null;
        const ageConflict = /contradictoire|moins de trois ans|moins de 3 ans/.test(body) && minAge !== null && minAge < 3;
        const audiences = ['Femme', 'Homme', 'Bébé', 'Enfant', 'Adolescent', 'Maman', 'Papa', 'Grands-parents', 'Partenaire', 'Ami', 'Collègue'].filter(a => text.includes(normalize(a)));
        const occasions = ['Noël', 'Anniversaire', 'Saint-Valentin', 'Fête des Mères', 'Fête des Pères', 'Naissance', 'Mariage', 'Crémaillère', 'Remerciement'].filter(o => text.includes(normalize(o)));
        const rawBrand = typeof d.brand === 'string' && !/^(amazon|cdiscount|darty)$/i.test(d.brand) ? d.brand : knownBrands.find(b => normalize(meta.title).includes(normalize(b))) || directoryBrands.find(b => meta.tags.some(t => normalizeBrandTag(t) === normalizeBrandTag(b.name) || normalizeBrandTag(t) === b.slug))?.name || meta.tags.find(t => /^(adidas|apple|barbie|beats|canon|casio|clarins|cosrx|fisher.price|hasbro|huawei|jbl|lego|logitech|mattel|moulinex|ninja|nuxe|play.?doh|playmobil|prozis|rituals|samsung|swarovski|tefal|vtech|xiaomi|yves rocher|l'occitane|baija|adopt|blissim)$/i.test(t)) || 'Autres marques';
        const brand = canonicalBrand(rawBrand);
        const g: Gift = { tags: meta.tags, id: meta.slug, title: meta.title, description: meta.description, image: meta.image, alt: meta.imageAlt, brand, merchant: meta.merchant || 'Marchand dans l’article', href: '/article/' + meta.slug, go: '/go/' + (meta.affiliateAlias || meta.slug), price, reference: referenceKind && price !== null && rawRef !== null && rawRef > price ? rawRef : null, referenceKind, checked, published: meta.date, ends: meta.endDate, interests, minAge: ageConflict ? null : minAge, adultOnly: /alcool|whisky|vin rouge|champagne|erot|preservatif/.test(text), audiences, occasions };
        if ((!includeStale && !fresh(g, now)) || /\.svg(?:$|\?)/.test(g.image) || !g.image.startsWith('/images/')) {
            excluded++;
            continue;
        }
        seen.add(key);
        gifts.push(g);
    }
    return { gifts, latest: gifts.map(g => g.checked!).sort().at(-1) || null, excluded };
}
