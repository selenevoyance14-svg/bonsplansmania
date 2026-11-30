import { emptyProfile, fresh, INTERESTS, OCCASIONS, recommend, type Gift } from './gift-engine';
import { GIFT_THEMES, giftPotential, matchesTheme, normalizedTerm } from './gift-relevance';
import { reviewDue, reviewPolicy } from './gift-freshness';
export type GiftNeed = { id: string; kind: string; name: string; count: number; target: number; missing: number; suggestion: string; query: string; examples: { title: string; href: string }[] };
export function giftPilot(gifts: Gift[], now: number) {
  const live = recommend(gifts, emptyProfile, now);
  const rows: GiftNeed[] = [];
  function add(id: string, kind: string, name: string, target: number, suggestion: string, query: string, accepts: (g: Gift) => boolean) {
    const products = live.filter(accepts);
    rows.push({ id, kind, name, count: products.length, target, missing: Math.max(0, target - products.length), suggestion, query, examples: products.slice(0, 3).map(g => ({ title: g.title, href: g.href })) });
  }
  const brands = [...new Set(['Clarins', 'Nuxe', 'Rituals', 'Caudalie', 'LEGO', 'VTech', 'Mustela', 'Ninja', 'COSRX', 'Medicube', ...gifts.filter(g => giftPotential(g) >= 30).map(g => g.brand)])].filter(b => b !== 'Autres marques');
  for (const brand of brands) {
    const match = (g: Gift) => normalizedTerm(g.brand) === normalizedTerm(brand);
    add('brand-' + brand, 'Marques', brand, 5, `5 cadeaux ${brand} à rechercher`, brand, match);
    for (const cap of [20, 50]) add(`brand-budget-${brand}-${cap}`, 'Marques & budgets', `${brand} · moins de ${cap} €`, 5, `5 cadeaux ${brand} à moins de ${cap} €`, `${brand} moins de ${cap} €`, g => match(g) && g.price !== null && g.price < cap);
  }
  for (const theme of GIFT_THEMES) add(theme.id, theme.kind, theme.title, theme.kind === 'Licences' ? 10 : 5, `${theme.kind === 'Licences' ? 10 : 5} idées cadeaux : ${theme.title}`, theme.terms[0], g => matchesTheme(g, theme));
  for (const interest of INTERESTS) add('world-' + interest, 'Catégories', interest, 10, `10 idées cadeaux ${interest.toLocaleLowerCase('fr-FR')} à comparer`, interest, g => g.interests.includes(interest));
  for (const cap of [5, 10, 15, 20, 30, 50]) add('budget-' + cap, 'Budgets', `Moins de ${cap} €`, 10, `10 idées cadeaux à moins de ${cap} €`, `moins de ${cap} €`, g => g.price !== null && g.price < cap);
  for (const occasion of OCCASIONS.filter(o => o !== emptyProfile.occasion)) add('occasion-' + occasion, 'Occasions', occasion, 10, `10 cadeaux pour ${occasion}`, occasion, g => g.occasions.includes(occasion));
  for (const age of [1, 3, 6, 10, 16]) {
    const eligible = new Set(recommend(live, { ...emptyProfile, recipient: age < 13 ? 'Enfant' : 'Adolescent', age: String(age) }, now).map(g => g.id));
    add('age-' + age, 'Âges', `${age} an${age === 1 ? '' : 's'}`, 7, `7 cadeaux pour un enfant de ${age} an${age === 1 ? '' : 's'}`, `cadeau enfant ${age} an${age === 1 ? '' : 's'}`, g => eligible.has(g.id));
  }
  add('rituals-box', 'Articles groupés', 'Coffrets Rituals', 10, '10 coffrets Rituals à offrir', 'coffret Rituals', g => normalizedTerm(g.brand) === 'rituals' && /coffret|box/.test(normalizedTerm(g.title)));
  add('vtech-baby', 'Articles groupés', 'Jouets VTech pour bébé', 7, '7 jouets VTech pour bébé', 'VTech bébé', g => normalizedTerm(g.brand) === 'vtech' && g.minAge !== null && g.minAge <= 2 && !g.adultOnly);
  add('kbeauty-box', 'Articles groupés', 'Coffrets beauté coréenne', 5, '5 coffrets beauté coréenne', 'coffret beauté coréenne', g => matchesTheme(g, GIFT_THEMES.find(t => t.id === 'kbeauty')!) && /coffret|box/.test(normalizedTerm(g.title)));
  const review = gifts.filter(g => giftPotential(g) >= 30).map(g => ({ id: g.id, title: g.title, href: g.href, go: g.go, merchant: g.merchant, checked: g.checked, hours: reviewPolicy(g.merchant).hours, due: reviewDue(g.checked, g.merchant, g.ends), retained: fresh(g, now) })).sort((a,b) => a.due - b.due || a.id.localeCompare(b.id));
  return { generatedAt: new Date(now).toISOString(), live: live.length, reviewTotal: review.length, reviewDueTotal: review.filter(r=>!r.retained).length, rows: rows.sort((a,b) => b.missing / b.target - a.missing / a.target || a.kind.localeCompare(b.kind) || a.name.localeCompare(b.name, 'fr')), review: review.filter(r=>!r.retained).slice(0,100) };
}
export type GiftPilot = ReturnType<typeof giftPilot>;
export function researchBrief(row: GiftNeed) { return `${row.suggestion}\nSujet de recherche, pas une offre confirmée.\nCatalogue récent : ${row.count} produit(s) compatible(s) sur ${row.target} souhaités ; ${row.missing} à trouver.\nRecherche : ${row.query}\nÀ vérifier : référence, prix actuel, prix de référence daté, livraison, stock, âge, photo et lien partenaire. Ne publier que les offres confirmées, même si leur nombre est inférieur au titre proposé.`; }
