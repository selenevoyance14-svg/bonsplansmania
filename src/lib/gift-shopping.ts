import { emptyProfile, INTERESTS, RECIPIENTS, recommend, type Gift } from './gift-engine';
export const normalizeGiftText = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’']/g,' ').toLowerCase().replace(/[^a-z0-9€.,]+/g,' ').trim();
const has = (text: string, value: string) => (' '+text+' ').includes(' '+normalizeGiftText(value)+' ');
const aliases: Record<string,string[]> = { Beauté:['beaute','soin','soins','parfum','maquillage'], Jouets:['jouet','jouets','jeu','jeux','peluche','poupee'], Bébé:['bebe','naissance'], Gaming:['gaming','ps5','switch','console'], 'High-tech':['tech','high tech','ecouteurs','casque','enceinte','telephone'], Mode:['mode','bijoux','montre','vetement'], Maison:['maison','deco','decoration'], Cuisine:['cuisine','cuisiner','cafe','air fryer'], Gourmandises:['gourmand','chocolat','miel'], Sport:['sport','fitness','randonnee'], 'Bien-être':['bien etre','massage'], 'Loisirs créatifs':['creatif','creatifs','dessin','pate a modeler'], Jardin:['jardin','plantes'], Animaux:['chat','chien','animaux'], Lecture:['lecture','livre','liseuse'], Expériences:['experience','sejour'] };
export function searchGifts(gifts: Gift[], query: string, now: number) {
 const text=normalizeGiftText(query);
 const brands=[...new Set(gifts.map(g=>g.brand))].filter(b=>b!=='Autres marques' && has(text,b));
 const interests=Object.entries(aliases).filter(([,words])=>words.some(w=>has(text,w))).map(([i])=>i);
 const ageMatch=text.match(/\b(\d{1,3})\s*ans?\b/);
 const budgetMatch=text.match(/(?:moins de|maximum|max|budget|sous|jusqu a|pour)\s*(\d+(?:[.,]\d{1,2})?)\s*(?:€|euros?)|\b(\d+(?:[.,]\d{1,2})?)\s*(?:€|euros?)/);
 const budget=budgetMatch ? Number((budgetMatch[1]||budgetMatch[2]).replace(',','.')):null;
 const strict=budgetMatch && /moins de|sous/.test(budgetMatch[0]);
 const recipient=RECIPIENTS.find(r=>has(text,r)) || (ageMatch&&Number(ageMatch[1])<18?'Enfant':'');
 const profile={...emptyProfile,brands,interests,recipient,age:ageMatch?.[1]||'',budget:budget!==null?String(strict?Math.max(0,budget-0.01):budget):''};
 const ignored=new Set(normalizeGiftText(`cadeau cadeaux idee idees pour un une des de du la le les mon ma mes son sa ses a au aux et avec qui aime moins maximum max budget sous jusqu euros euro ans an ${recipient} ${brands.join(' ')} ${Object.values(aliases).flat().join(' ')}`).split(' '));
 const productWords=new Set(['parfum','peluche','poupee','casque','enceinte','ecouteurs','telephone','montre','chocolat','miel','livre','liseuse','massage','ps5','switch']);
 const tokens=text.split(' ').filter(t=>t.length>1&&(!ignored.has(t)||productWords.has(t))&&!/^\d|€/.test(t));
 const results=recommend(gifts,profile,now).filter(g=>tokens.every(t=>normalizeGiftText([g.title,g.description,g.brand,...g.interests].join(' ')).includes(t)));
 const criteria=[...brands,...interests,recipient,ageMatch?ageMatch[1]+' ans':'',budget!==null?(strict?'Moins de ':'Maximum ')+budget+' €':'',...tokens.map(t=>'Mot : '+t)].filter(Boolean);
 return {results,criteria,profile};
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
 for(const age of [1,3,6,8,10,14])add('age-'+age,'Des idées pour ses '+age+' ans','Âges',recommend(live,{...emptyProfile,recipient:'Enfant',age:String(age),interests:['Jouets','Loisirs créatifs','Gaming']},now));
 for(const licence of ['Disney','Star Wars','Harry Potter','Pokémon','Marvel','Barbie','Bluey','Pat Patrouille','Sonic','Minecraft']) add('licence-'+licence,licence+' : entrez dans son univers','Licences',live.filter(g=>has(normalizeGiftText(g.title+' '+g.description),licence)));
 for(const who of ['Femme','Homme','Bébé','Enfant','Adolescent','Maman','Papa'])add('who-'+who,'Une attention pour '+who.toLowerCase(),'Destinataires',recommend(live,{...emptyProfile,recipient:who},now).filter(g=>g.audiences.includes(who)));
 for(const [word,title] of [['cafe','Pour les amoureux du café'],['parfum','Pour les passionnés de parfum'],['puzzle','Une pause puzzle'],['fleurs','Des fleurs à garder'],['chat','Pour les amoureux des chats']])add('passion-'+word,title,'Passions',live.filter(g=>normalizeGiftText(g.title+' '+g.description).includes(word)));
 return result.slice(0,100);
}
