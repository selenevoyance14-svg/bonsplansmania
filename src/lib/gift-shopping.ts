import { practicalTerms, GIFT_THEMES, matchesTheme, normalizedTerm } from './gift-relevance';
import { emptyProfile, INTERESTS, RECIPIENTS, OCCASIONS, recommend, type Gift } from './gift-engine';
export const normalizeGiftText = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’']/g,' ').toLowerCase().replace(/[^a-z0-9€.,]+/g,' ').trim();
const has = (text: string, value: string) => (' '+text+' ').includes(' '+normalizeGiftText(value)+' ');
const aliases: Record<string,string[]> = { Beauté:['beaute','soin','soins','parfum','maquillage'], Jouets:['jouet','jouets','jeu','jeux','peluche','poupee'], Bébé:['bebe','naissance'], Gaming:['gaming','ps5','switch','console'], 'High-tech':['tech','high tech','ecouteurs','casque','enceinte','telephone'], Mode:['mode','bijoux','montre','vetement'], Maison:['maison','deco','decoration'], Cuisine:['cuisine','cuisiner','cafe','air fryer'], Gourmandises:['gourmand','chocolat','miel'], Sport:['sport','fitness','randonnee'], 'Bien-être':['bien etre','massage'], 'Loisirs créatifs':['creatif','creatifs','dessin','pate a modeler'], Jardin:['jardin','plantes'], Animaux:['chat','chien','animaux'], Lecture:['lecture','livre','liseuse'], Expériences:['experience','sejour'] };
export function searchGifts(gifts: Gift[], query: string, now: number) {
 const text=normalizeGiftText(query).replace(/[.,](?!\d)/g, ' ').replace(/\s+/g,' ').trim();
 const brands=[...new Set(gifts.map(g=>g.brand))].filter(b=>b!=='Autres marques' && has(text,b));
 const interests=Object.entries(aliases).filter(([,words])=>words.some(w=>has(text,w))).map(([i])=>i);
 const ageMatch=text.match(/\b(\d{1,3})\s*ans?\b/);
 const monthMatch=text.match(/\b(\d{1,3})\s*mois\b/);
 const budgetMatch=text.match(/(?:moins de|maximum|max|budget|sous|jusqu a|pour)\s*(\d+(?:[.,]\d{1,2})?)\s*(?:€|euros?\b|e\b)|\b(\d+(?:[.,]\d{1,2})?)\s*(?:€|euros?\b|e\b)/);
 const budget=budgetMatch ? Number((budgetMatch[1]||budgetMatch[2]).replace(',','.')):null;
 const strict=budgetMatch && /moins de|sous/.test(budgetMatch[0]);
 const recipient=RECIPIENTS.find(r=>has(text,r)) || (monthMatch?'Bébé':'') || (/\b(mamie|papi)\b/.test(text) ? 'Grands-parents' : '') || (/\b(fille|garcon|ado|adolescente)\b/.test(text) ? (ageMatch ? Number(ageMatch[1]) < 13 ? 'Enfant' : Number(ageMatch[1]) < 18 ? 'Adolescent' : '' : /\bado(?:lescente)?\b/.test(text) ? 'Adolescent' : 'Enfant') : ageMatch&&Number(ageMatch[1])<18?(Number(ageMatch[1])>=13?'Adolescent':'Enfant'):'');
 const audience=/\bfille\b/.test(text)?'Femme':/\bgarcon\b/.test(text)?'Homme':'';
 const occasion=/maitresse|atsem/.test(text)?'Maîtresse et ATSEM':OCCASIONS.find(o=>has(text,o))||emptyProfile.occasion;
 const allowPractical=practicalTerms.test(text) || /\b(omega 3|deodorant|creme de jour|gel lavant|complement alimentaire|beurre de cacao|droguerie)\b|\b(lessive|detergent|aspirateur|imprimante|litiere|tondeuse|debroussailleuse|croquettes)\b|robot (?:de )?piscine|repeteur wifi|cartouche.*encre/.test(text);
 const profile={...emptyProfile,ageMonths:monthMatch?.[1]||'',brands,interests,recipient,audience,occasion,allowPractical,allowChildToys:false,age:ageMatch?.[1]||'',budget:budget!==null?String(strict?Math.max(0,Math.round(budget*100)-1)/100:budget):''};
 const requestedThemes=GIFT_THEMES.filter(t=>t.terms.some(term=>has(text,term)));
 profile.allowChildToys = requestedThemes.some(t=>t.kind==='Licences');
 const ignored=new Set(normalizeGiftText(`pendaison sans occasion particuliere fille garcon ado adolescente coffrets maman papa mamie papi environ cher mois offrir recherche cherche souhaiter souhaite je voudrais anniversaire noel fete petit petite original originaux cadeau cadeaux idee idees pour un une des de du la le les mon ma mes son sa ses a au aux et avec qui aime moins maximum max budget sous jusqu euros euro ans an ${requestedThemes.flatMap(t=>t.terms).join(' ')} ${recipient} ${occasion} ${brands.join(' ')} ${Object.values(aliases).flat().join(' ')}`).split(' '));
 const productWords=new Set(['parfum','peluche','poupee','casque','enceinte','ecouteurs','telephone','montre','chocolat','miel','livre','liseuse','massage','ps5','switch']);
 for(const theme of requestedThemes)for(const term of theme.terms)for(const word of normalizedTerm(term).split(' '))productWords.delete(word);
 const tokens=text.split(' ').filter(t=>t.length>1&&(!ignored.has(t)||productWords.has(t))&&!/^\d|€/.test(t));
 const results=recommend(gifts,profile,now).filter(g=>(!requestedThemes.length||requestedThemes.some(t=>matchesTheme(g,t)))&&tokens.every(t=>normalizeGiftText([g.title,g.description,g.brand,g.merchant,...g.interests].join(' ')).includes(t)));
 const criteria=[...brands,...interests,recipient,audience==='Femme'?'Fille':audience==='Homme'?'Garçon':'',occasion!==emptyProfile.occasion?occasion:'',allowPractical?'Recherche explicite d’un équipement ou consommable':'',monthMatch?monthMatch[1]+' mois':ageMatch?ageMatch[1]+(Number(ageMatch[1])===1?' an':' ans'):'',budget!==null?(strict?'Moins de ':'Maximum ')+budget+' €':'',...tokens.map(t=>'Mot : '+t)].filter(Boolean);
 return {results,criteria:[...new Set(criteria)],profile};
}
export type ShoppingCollection={id:string;title:string;kind:string;gifts:Gift[]};
export function shoppingCollections(gifts: Gift[], now: number): ShoppingCollection[] {
 const live=recommend(gifts,emptyProfile,now); const result:ShoppingCollection[]=[];
 const add=(id:string,title:string,kind:string,items:Gift[])=>{if(items.length)result.push({id,title,kind,gifts:items});};
 const brands=[...new Set(live.map(g=>g.brand))].filter(b=>b!=='Autres marques');
 const preferred=['Clarins','Nuxe','Rituals','Caudalie','LEGO','VTech','Mustela','Ninja','Disney'];
 brands.sort((a,b)=>(preferred.includes(a)?preferred.indexOf(a):99)-(preferred.includes(b)?preferred.indexOf(b):99)||a.localeCompare(b,'fr'));
 for(const brand of brands.slice(0,52))add('brand-'+brand,brand+' : les idées à offrir','Marques',live.filter(g=>g.brand===brand));
 for(const interest of INTERESTS)add('world-'+interest,'Des cadeaux '+interest.toLowerCase(),'Univers',live.filter(g=>g.interests.includes(interest)));
 for(const cap of [5,10,15,20,30,50])add('budget-'+cap,'Petites attentions à moins de '+cap+' €','Budgets',live.filter(g=>g.price!==null&&g.price<cap));
 for(const age of [1,3,6,8,10,14])add('age-'+age,'Des idées pour '+(age===1?'son premier anniversaire':'ses '+age+' ans'),'Âges',recommend(live,{...emptyProfile,recipient:'Enfant',age:String(age),interests:['Jouets','Loisirs créatifs','Gaming']},now));
 for(const theme of GIFT_THEMES)add(theme.id,theme.title,theme.kind,live.filter(g=>matchesTheme(g,theme)));
 for(const who of ['Femme','Homme','Bébé','Enfant','Adolescent','Maman','Papa'])add('who-'+who,'Une attention pour '+who.toLowerCase(),'Destinataires',recommend(live,{...emptyProfile,recipient:who},now).filter(g=>g.audiences.includes(who)));
 for(const [word,title] of [['cafe','Pour les amoureux du café'],['parfum','Pour les passionnés de parfum'],['puzzle','Une pause puzzle'],['fleurs','Des fleurs à garder'],['chat','Pour les amoureux des chats']])add('passion-'+word,title,'Passions',live.filter(g=>normalizeGiftText(g.title+' '+g.description).includes(word)));
 for(const [low,high] of [[0,2],[3,5],[6,8],[9,12],[13,15],[16,17]])add('range-'+low+'-'+high,'Cadeaux de '+low+' à '+high+' ans','Âges',recommend(live,{...emptyProfile,recipient:low>=13?'Adolescent':'Enfant',age:String(low)},now).filter(g=>low>=13 ? (g.minAge===null||g.minAge>=8) : g.minAge!==null&&g.minAge>=Math.max(0,low-2)));
 for(const brand of preferred.filter(b=>brands.includes(b)))for(const cap of [30,50])add('brand-budget-'+brand+'-'+cap,brand+' à moins de '+cap+' €','Marques & budgets',live.filter(g=>g.brand===brand&&g.price!==null&&g.price<cap));

 const quick=live.filter(g=>/carte cadeau|numerique|retrait|click.*collect/i.test(g.title+' '+g.description));
 add('last-minute','Dernière minute : retrait et délais à vérifier','Occasions',quick);
 return result.slice(0,160);
}

export function similarCollections(collections:ShoppingCollection[], query:string, gifts:Gift[], now:number){
 const search=searchGifts(gifts,query,now);
 const ids=new Set(search.results.map(g=>g.id));
 const candidates=collections.filter(c=>(!c.id.startsWith('world-')||!search.profile.interests.length||search.profile.interests.includes(c.id.slice(6)))&&(!c.id.startsWith('who-')||c.id.slice(4)===search.profile.recipient)&&(!/^(?:age|range)-/.test(c.id)||Boolean(search.profile.age)));
 const related=candidates.map(c=>{const compatible=recommend(c.gifts,{...search.profile,brands:[]},now);return {...c,gifts:compatible,score:compatible.filter(g=>ids.has(g.id)).length*5+(compatible.some(g=>search.profile.brands.includes(g.brand))?4:0)+(compatible.some(g=>g.interests.some(i=>search.profile.interests.includes(i)))?1:0)+(normalizedTerm(c.title).includes(normalizedTerm(query))?2:0)};}).filter(c=>c.gifts.length&&c.score>0).sort((a,b)=>b.score-a.score);
 const signatures=new Set<string>();
 return related.filter(c=>{const signature=c.gifts.map(g=>g.id).sort().join('|');if(signatures.has(signature))return false;signatures.add(signature);return true;}).slice(0,4);
}
export function giftCoverage(gifts:Gift[], now:number){
 const live=recommend(gifts,emptyProfile,now);const rows:{kind:string;name:string;count:number;status:string}[]=[];
 const add=(kind:string,name:string,count:number)=>rows.push({kind,name,count,status:count===0?'Manquant':count<3?'À enrichir':'Couvert'});
 for(const t of GIFT_THEMES)add(t.kind,t.title,live.filter(g=>matchesTheme(g,t)).length);
 for(const brand of ['Clarins','Nuxe','Rituals','Caudalie','LEGO','VTech','Mustela','Ninja','Disney','COSRX','Medicube'])add('Marques',brand,live.filter(g=>normalizedTerm(g.brand)===normalizedTerm(brand)).length);
 for(const interest of INTERESTS)add('Univers',interest,live.filter(g=>g.interests.includes(interest)).length);
 return rows.sort((a,b)=>a.count-b.count||a.name.localeCompare(b.name,'fr'));
}
