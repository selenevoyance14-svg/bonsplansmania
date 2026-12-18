import type { Gift } from './gift-engine';
export const giftText = (g: Gift) => [g.title,g.description,g.brand,...(g.tags||[])].join(' ').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’']/g,' ').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
export const editorialChoices = ['auto','favorite','suitable','exclude'] as const;
export type GiftChoice = typeof editorialChoices[number];
export const practicalTerms = /\b(?:omega ?[369]|omegas? 3|complements? alimentaires?|gelules?|vitamines? [abcdek0-9]+|probiotiques?|magnesium|collagene marin|proteine en poudre|bcaa|soins? medicaux|paramedical|attelles?|bequilles?|compresses?|glucometre|antiseptique|aspirine|paracetamol|tests? de grossesse|protections? urinaires?|papier hygienique|dosettes?|capsules? de cafe|lait de croissance|lait en poudre|eau nettoyante|essuie tout|huile de douche|gel douche|confiture|boite de conserve|ampoules? led|fusibles?|visserie|roulements?|toner|lingettes?|serpilliere|liquide vaisselle|pastilles? lave vaisselle|multivitamines?|proteines?|whey|creatine|deodorants?|anti transpirants?|dentifrices?|brosses? a dents|bains? de bouche|cremes? de jour|gels? (?:douche|lavants?|intimes?)|savons?|shampoo?ings?|cotons?|lingettes?|lessives?|produits? menagers?|droguerie|eponges?|detergents?|couches|lait infantile|liniment|creme de change|recharges?|consommables?|piles?|cartouches?|filtres? de rechange|lames? de rasoir|medicaments?|pansements?|serum physiologique|thermometres?|tensiometres?|dispositif medical|ortheses?|eau minerale|riz|farine|pates alimentaires|huile d olive|beurre de cacao|conserves?|petits pots|pieces? detachees?|cables?|adaptateurs?|chargeurs?|connecteurs?|duos rechargeables?)\b/;
export function giftPotential(g: Gift): number {
 if (g.choice === 'exclude') return 0;
 if (g.choice === 'favorite') return 130;
 if (g.choice === 'suitable') return 85;
 const text=giftText(g);
 const title=normalizedTerm(g.brand+' '+g.title);
 const set=/\b(coffrets?|box|trousse cadeau|assortiment gourmand|panier gourmand|kit creatif|crackers)\b/.test(title);
 if (/\b(gelules?|complements? alimentaires?|omega ?3|proteines? en poudre|whey|medicaments?|couches|lessives?|detergents?|pieces detachees)\b/.test(title)) return 10;
 if (!set && (practicalTerms.test(title) || /\b(vitamines?|cafe moulu|dosettes?|capsules? de cafe|papier toilette|essuie tout|sacs? poubelle|javel|croquettes?|patee pour chat|litiere|produits? d entretien|liquide vaisselle|adoucissant|detachant|serviettes? hygieniques?|protections? urinaires?)\b/.test(title))) return 10;
 if (/tondeuse autoportee|tracteur de jardin|robot tondeuse|robot (?:de )?piscine|debroussailleuse|nettoyeur haute pression|imprimante|routeur|repeteur wifi|distributeur croquettes|meuble sous lavabo|hotte|refrigerateur|lave linge|scie beton|aspirateur/.test(title)) return 10;
 if (set || /\b(peluche|bougie|yankee candle|diffuseur|plaid|decoration|doudou|eveil|bijoux?|collier|bracelet|sac|montre|echarpe|casque|ecouteurs|enceinte|liseuse|livre|puzzle|jeu de societe|lego|playmobil|barbie|play doh|scribble snacks|kusmi tea|palais des thes|mon bijou secret|adopt|parfum|wonderbox|smartbox)\b/.test(title)) return 90;
 if (g.interests.some(i=>['Jouets','Loisirs créatifs','Lecture','Gaming','Expériences'].includes(i))) return 70;
 if (/cadeau|offrir/.test(text)) return 55;
 return 35;
}
export type GiftTheme={id:string;title:string;kind:string;terms:string[]};
export const GIFT_THEMES: GiftTheme[] = [
 ...['Stitch','Disney','Harry Potter','Pokémon','Marvel','Pat Patrouille','Star Wars','Barbie','Bluey','Sonic','Minecraft','La Reine des Neiges','Spiderman'].map(name=>({id:'licence-'+name,title:name+' : son univers en cadeau',kind:'Licences',terms:[name,...(name==='Pat Patrouille'?['Pat’Patrouille','Paw Patrol']:name==='Spiderman'?['Spider-Man']:[])]})),
 {id:'kbeauty',title:'Beauté coréenne : les rituels à découvrir',kind:'Passions',terms:['beaute coreenne','k beauty','COSRX','Medicube','Mizon','Numbuzin','Dr Althea','Beauty of Joseon','Erborian']},
 {id:'beauty-boxes',title:'Box beauté et éditions limitées',kind:'Passions',terms:['box beaute','Blissim','Prescription Lab','Glowria','Biotyfull','My Little Box']},
 {id:'perfume',title:'Parfums : une attention qui lui ressemble',kind:'Passions',terms:['parfum','eau de toilette','eau de cologne']},
 {id:'montessori',title:'Jouets Montessori : découverte et manipulation',kind:'Passions',terms:['Montessori']},
 {id:'gourmet-boxes',title:'Coffrets gourmands à partager',kind:'Passions',terms:['coffret gourmand','coffret chocolat','coffret cafe','coffret the','assortiment chocolat']},
 {id:'coffee',title:'Pour les amoureux du café',kind:'Passions',terms:['cafe','cafetiere','expresso']},
 {id:'creative',title:'Créer, dessiner et imaginer',kind:'Passions',terms:['aquarelle','dessin','broderie','pate a modeler','loisirs creatifs']},
 {id:'flowers',title:'Des fleurs qui restent',kind:'Passions',terms:['botanicals','bouquet','fleurs a construire']},
 {id:'original',title:'Petits cadeaux qui sortent de l’ordinaire',kind:'Passions',terms:['Scribble Snacks','chaussons croissant','coussin cookie','peluche pain d epices','boite musicale']},
];
export const normalizedTerm=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’']/g,' ').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
export function matchesTheme(g:Gift,theme:GiftTheme){const text=' '+giftText(g)+' ';return theme.terms.some(t=>text.includes(' '+normalizedTerm(t)+' '));}
