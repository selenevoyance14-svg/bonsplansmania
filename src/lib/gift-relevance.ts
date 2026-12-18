import type { Gift } from './gift-engine';
export const giftText = (g: Gift) => [g.title,g.description,g.brand,...(g.tags||[])].join(' ').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’']/g,' ').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
export function giftPotential(g: Gift): number {
 const text=giftText(g);
 const title=normalizedTerm(g.title);
 if (/\b(omega [369]|omegas? 3|complements? alimentaires?|gelules?|deodorants?|anti transpirants?|cremes? de jour|gel lavant|droguerie|beurre de cacao|duos rechargeables?)\b/.test(title) && !/\b(coffret cadeau|box cadeau)\b/.test(title)) return 10;
 if (/\b(peluche|bougie bijou|jeu de societe|coffret|lego|play doh|scribble snacks|kusmi tea|palais des thes|mon bijou secret|adopt)\b/.test(normalizedTerm(g.brand+' '+g.title))) return 90;
 if (/\blessive\b|\bdetergent\b|\badoucissant\b|\bdetachant\b|liquide vaisselle|capsules? lave vaisselle|tablettes? lave vaisselle|lingettes? desinfectantes?|papier toilette|essuie tout|sacs? poubelle|\bjavel\b|\bcouches\b|protections? urinaires?|serviettes? hygieniques?|croquettes?|patee pour chat/.test(text)) return 0;
 if (/tondeuse autoportee|tracteur de jardin|robot tondeuse|robot (?:de )?piscine|debroussailleuse|nettoyeur haute pression|cartouches? d encre|imprimante|routeur|repeteur wifi|distributeur croquettes|litiere|meuble sous lavabo|hotte|refrigerateur|lave linge|scie beton|aspirateur/.test(text)) return 10;
 if (/coffret|cadeau|peluche|bijou|collier|bracelet|parfum|bougie|puzzle|lego|playmobil|barbie|stitch/.test(text)) return 75;
 if (g.interests.some(i=>['Jouets','Loisirs créatifs','Lecture','Gaming','Expériences'].includes(i))) return 65;
 if (g.interests.some(i=>['Beauté','Mode','High-tech','Gourmandises','Cuisine','Bien-être','Sport'].includes(i))) return 50;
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
