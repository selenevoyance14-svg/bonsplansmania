import {observed} from "./offer-observation";
import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { getAllArticles, isEffectivelyExpired } from './articles';
import { ageInYears, priceForBudget, referenceFor } from './gift-details';
import { amount, fresh, giftImageAllowed, type Gift, type GiftInterest } from './gift-engine';
import { BRAND_DEFINITIONS, normalizeBrandTag } from './brand-directory';
const rules: [
    GiftInterest,
    RegExp
][] = [['Beauté', /beaute|parfum|maquillage|cosrx|medicube|mizon|numbuzin|dr.althea|erborian|coffret.*soin|nuxe|clarins|rituals|loccitane|l'occitane|yves rocher|caudalie|lancome/], ['Jouets', /jouet|lego|playmobil|vtech|fisher.price|barbie|poupee|peluche|play.?doh|jeu de societe/], ['Bébé', /bebe|puericulture|mustela|chicco|babymoov|avent|naissance/], ['Gaming', /gaming|playstation|nintendo|xbox|manette|jeu ps5|logitech.*volant/], ['High-tech', /high.tech|\btech\b|ecouteur|casque|enceinte|tablette|smartphone|montre connect|liseuse/], ['Mode', /\b(?:mode|bijoux?|colliers?|bracelets?|montres?|vetements?|chaussons?|bonnets?|sacoches?|echarpes?|doudounes?|joggings?|sweats?|baskets?|pantalons?|robes?|swarovski|pandora)\b/], ['Maison', /\bmaison\b|decoration|bougie|diffuseur/], ['Cuisine', /cuisine|moulinex|tefal|ninja|air.fryer|patiss|cafetiere|raclette/], ['Gourmandises', /chocolat|gourmand|miel|bonbon|amande|cafe/], ['Sport', /\bsport\b|fitness|haltere|musculation|velo|randonnee|gants mma|sac d'hydratation|metcon/], ['Bien-être', /bien.etre|massage|masque sommeil/], ['Loisirs créatifs', /loisirs.creatifs|play.?doh|aquarell|crayon|broderie|puzzle/], ['Jardin', /jardin|plante|botanicals/], ['Animaux', /\bchat\b|\bchien\b|animalerie/], ['Lecture', /\blivre\b|kindle|liseuse|lecture/], ['Expériences', /sejour|spectacle|experience|atelier|parc.*billet/]];
const normalize = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/’/g, "'").toLowerCase();
const knownBrands = ['Beauty of Joseon', 'Cosmopolitan', 'Casio', 'Timex', 'Sony', 'Bose', 'Philips', 'Calor', 'Braun', 'HP', 'Dell', 'Acer', 'Asus', 'Lenovo', 'Google', 'Garmin', 'Polar', 'Salomon', 'Reebok', 'Converse', 'Nike', 'Under Armour', 'Lacoste', 'Tommy Hilfiger', 'Calvin Klein', 'Pandora', 'Le Creuset', 'Kinderkraft', 'Béaba', 'Stokke', 'Catit', 'Petkit', 'Feandrea', 'Scribble Snacks', 'Adidas', 'Adopt', 'Apple', 'Baïja', 'Barbie', 'Beats', 'Blissim', 'Canon', 'Clarins', 'COSRX', 'Fisher-Price', 'Hasbro', 'Huawei', 'JBL', 'LEGO', 'Logitech', 'Mattel', 'Moulinex', 'Ninja', 'Nuxe', 'Play-Doh', 'Playmobil', 'Prozis', 'Rituals', 'Samsung', 'Swarovski', 'Tefal', 'VTech', 'Xiaomi', "Yves Rocher", "L’Occitane"];
const directoryBrands = BRAND_DEFINITIONS.filter(b => !/amazon|cdiscount|darty|carrefour|leclerc|boulanger|rakuten|aliexpress|manomano|showroomprive|electro-depot/.test(b.slug));
function canonicalBrand(value: string) { return knownBrands.find(b => normalize(b) === normalize(value)) || value; }
export function getGiftCatalog(now = Date.now(), includeStale = false): {
    asOf: number;
    gifts: Gift[];
    latest: string | null;
    excluded: number;
} {
    const gifts: Gift[] = [];
    let excluded = 0;
    const seen = new Set<string>();
    for (const { meta } of getAllArticles()) {
        if (!['bon-plan', 'box-beaute', 'calendrier-avent', 'guide'].includes(meta.category) || isEffectivelyExpired(meta) || meta.archiveOnly || meta.noindex) {
            excluded++;
            continue;
        }
        // Raw frontmatter is only read on the server, never expose tracking URLs to the client.
        const file = path.join(process.cwd(), 'content', meta.slug + '.mdx');
        if (!fs.existsSync(file))
            continue;
        const raw = matter(fs.readFileSync(file, 'utf8'));
        const d = raw.data;
        if (Array.isArray(d.products) && d.products.length) {
            for (const item of selectionGifts(d.products, meta.slug, meta.date, meta.endDate)) {
                if (!fresh(item, now)) continue;
                const identity = normalize(item.brand + ' ' + item.title.split(' · ')[0]);
                if (seen.has(identity) || seen.has(item.go)) continue;
                seen.add(identity);
                seen.add(item.go);
                gifts.push(item);
            }
            continue;
        }
        if (!meta.affiliateUrl || meta.category === "guide") continue;
        const text = normalize([meta.title, meta.description, ...meta.tags].join(' '));
        if (/concours|a gagner|test gratuit|candidature|\bcode promo\b|abonnement|satisfait.rembourse|100.?%.?rembourse|selection de|comparatif|bons plans.*:|complement alimentaire|huile essentielle.*gelul|glucosamine|creatine|whey|proteine|amino.pump|amino.acide|pre.workout|granions|magnesium|chardon.marie/.test(text))
            continue;
        if (/\b(?:top|comparatif|comparaison|selection)\b|(?:5|cinq|10|dix) (?:sets|coffrets|idees|casques|montres|cadeaux)/.test(normalize(meta.title))) continue;
        let destination=meta.affiliateUrl;try{for(let i=0;i<3;i++)destination=decodeURIComponent(destination);}catch{}
        if (/\/(?:landing|collections|black-friday|blackfriday)(?:\/|[?&#]|$)/i.test(destination)) continue;
        const product = normalize([meta.title, ...meta.tags].join(' '));
        const interests = rules.filter(([name, re]) => {
            if (name === 'Sport') return /\b(?:sports?|fitness|halteres?|musculation|velos?|randonnee|metcon)\b|gants mma|sac d.hydratation/.test(product.replace(/sport.outlet/g, ''));
            if (name === 'Gourmandises') return /chocolat|gourmand|miel|bonbon|amande|cafe/.test(product) && !/beaute|soin|cosmetique|parfum/.test(product);
            return re.test(text);
        }).map(([i]) => i);
        if (!interests.length)
            continue;
        const checked = observed(raw.content, true);
        const priceChecked = observed(raw.content);
        const key = meta.amazonAsin || meta.slug;
        if (seen.has(key))
            continue;
        const multiple = new Set([...raw.content.matchAll(/\/go\/([\w.-]+)/g)].map(m => m[1])).size > 1;
        if (/ventes privees/.test(normalize(meta.title)) || multiple && /selection|petits formats|lesquels choisir/.test(normalize(meta.slug + ' ' + meta.title))) continue;
        const price = checked === priceChecked ? priceForBudget(meta.price, meta.title) : null; // Sanitized Amazon metadata deliberately remains price-less when unconfirmed.
        const rawRef = amount(d.oldPrice || d.prix_origine || d.originalPrice);
        const referenceKind = referenceFor(d.oldPrice || d.prix_origine || d.originalPrice, raw.content);
        const minAge = ageInYears(raw.content);
        const audiences = ['Femme', 'Homme', 'Bébé', 'Enfant', 'Adolescent', 'Maman', 'Papa', 'Grands-parents', 'Partenaire', 'Ami', 'Collègue'].filter(a => text.includes(normalize(a)));
        const occasions = ['Noël', 'Anniversaire', 'Saint-Valentin', 'Fête des Mères', 'Fête des Pères', 'Naissance', 'Mariage', 'Crémaillère', 'Remerciement'].filter(o => text.includes(normalize(o)));
        const rawBrand = typeof d.brand === 'string' && !/^(amazon|cdiscount|darty)$/i.test(d.brand) ? d.brand : knownBrands.find(b => (' ' + normalize(meta.title).replace(/[^a-z0-9]+/g, ' ') + ' ').includes(' ' + normalize(b).replace(/[^a-z0-9]+/g, ' ') + ' ')) || directoryBrands.find(b => meta.tags.some(t => normalizeBrandTag(t) === normalizeBrandTag(b.name) || normalizeBrandTag(t) === b.slug))?.name || meta.tags.find(t => /^(adidas|apple|barbie|beats|canon|casio|clarins|cosrx|fisher.price|hasbro|huawei|jbl|lego|logitech|mattel|moulinex|ninja|nuxe|play.?doh|playmobil|prozis|rituals|samsung|swarovski|tefal|vtech|xiaomi|yves rocher|l'occitane|baija|adopt|blissim)$/i.test(t)) || 'Autres marques';
        const brand = canonicalBrand(rawBrand);
        const g: Gift = { tags: meta.tags, id: meta.slug, title: meta.title, description: meta.description, image: meta.image, alt: meta.imageAlt, brand, merchant: meta.merchant || 'Marchand dans l’article', href: '/article/' + meta.slug, go: '/go/' + (meta.affiliateAlias || meta.slug), price, reference: referenceKind && price !== null && rawRef !== null && rawRef > price ? rawRef : null, referenceKind, checked, published: meta.date, ends: meta.endDate, interests, minAge, adultOnly: /alcool|whisky|vin rouge|champagne|erot|preservatif/.test(text), audiences, occasions };
        if ((!includeStale && !fresh(g, now)) || /\.svg(?:$|\?)/.test(g.image) || !g.image.startsWith('/images/')) {
            excluded++;
            continue;
        }
        seen.add(key);
        gifts.push(g);
    }
    return { asOf: now, gifts, latest: gifts.map(g => g.checked!).sort().at(-1) || null, excluded };
}

// A grouped article is not itself a purchasable gift. Use only its dated,
// available individual offers, never a conditional basket or an Amazon snapshot.
function selectionGifts(products: ProductRow[], slug: string, published: string, ends?: string) {
    const result: Gift[] = [];
    for (const p of products) {
        if (!p?.brand || !p.name || !p.photo || !Array.isArray(p.offers)) continue;
        const text = normalize(p.brand + ' ' + p.name);
        let interests: GiftInterest[];
        if (/^lego\b|^play-doh|^asmodee|^hasbro|^buki |^clementoni|^canal toys|^science4you|^aquabeads/.test(text)) interests = ['Jouets'];
        else if (/^scribble snacks/.test(text)) interests = /trousse/.test(text) ? ['Loisirs créatifs'] : /sac |porte-cles/.test(text) ? ['Mode'] : ['Maison'];
        else if (/^kusmi tea|^palais des thes/.test(text)) interests = ['Gourmandises'];
        else if (/^mon bijou secret/.test(text)) interests = ['Maison'];
        else if (/^adopt\b/.test(text) && /30\s*ml/i.test(p.format)) interests = ['Beauté'];
        else continue;
        if (!giftImageAllowed(p.photo)) continue;
        for (const o of p.offers) {
            if (!o?.merchant || o.available !== true || !Number.isSafeInteger(o.cents) || o.cents <= 0 ||
                !o.checked || !/^[\w.-]+$/.test(o.alias || '') || o.asin || /amazon/i.test(o.merchant) || o.code || o.condition) continue;
            const label = /^adopt\b/.test(text) ? 'Eau de parfum ' : /^mon bijou secret/.test(text) ? 'Bougie bijou ' : interests.includes('Gourmandises') ? 'Thé ' : '';
            const title = [label + p.name, p.format].filter(Boolean).join(' · ');
            if (priceForBudget((o.cents / 100).toFixed(2) + ' €', p.name) === null) continue;
            result.push({
                title, brand: canonicalBrand(p.brand), interests, description: p.advice || '', image:p.photo, alt:p.alt || p.name,
                id: 'selection-' + o.alias, href: '/article/' + slug, go: '/go/' + o.alias,
                price:o.cents / 100, merchant:o.merchant, checked:o.checked, published, ends,
                reference:null, referenceKind:null, audiences:[], occasions:[],
                minAge:ageInYears((p.format || '').replace(/(\d+) ans et plus/i, 'dès $1 ans')), adultOnly:false,
            });
        }
    }
    return result;
}
type ProductRow = {
    brand:string; name:string; format:string; photo:string; alt:string; advice:string;
    offers:{merchant:string; available:boolean; cents:number; alias:string; checked:string; asin?:string; code?:string; condition?:string}[];
};
