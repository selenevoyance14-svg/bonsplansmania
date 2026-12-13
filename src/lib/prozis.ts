import { FEATURED_PARTNER } from './featured-partner';

export const shop='/go/prozis-boutique-dec26';
export const money=(cents:number)=>(cents/100).toLocaleString('fr-FR',{style:'currency',currency:'EUR'});
export function unit(price?:string){
 const m=price?.trim().match(/^(\d+)(?:[,.](\d{1,2}))?\s*€(?:\s+au lieu de \d+(?:[,.]\d{1,2})?\s*€)?$/i);
 if(!m)return null;
 const n=Number(m[1])*100+Number((m[2]||'').padEnd(2,'0'));
 return Number.isSafeInteger(n)&&n>0?n:null;
}
export function compareUnit(a:number|null,b:number|null,desc:boolean){
 if(a===null)return b===null?0:1;
 return b===null?-1:(desc?b-a:a-b);
}
export type Item={slug:string;title:string;price?:string;expired?:boolean;until?:number};
export const recipes=[
 {cap:2000,name:'Pause gourmande',items:[['bon-plan-prozis-nappage-caramel-beurre-sale-250g-novembre-2026','Nappage caramel au beurre salé 250 g',1],['bon-plan-prozis-whey-choco-butter-duo-cacao-noisette-200g-novembre-2026','Whey Choco Butter Duo cacao-noisette 200 g',2]]},
 {cap:3000,name:'Tenue de sport',items:[['prozis-legging-dynamis-noir-12-euros-2026','Legging Dynamis noir',1],['bon-plan-prozis-maniques-neosuede-vert-fonce-2026','Maniques NeoSuede vert foncé',1]]},
 {cap:5000,name:'En route pour la salle',items:[['prozis-legging-dynamis-noir-12-euros-2026','Legging Dynamis noir',1],['bon-plan-prozis-maniques-neosuede-vert-fonce-2026','Maniques NeoSuede vert foncé',1],['bon-plan-prozis-shaker-fusion-rose-aout-2026','Shaker Bottle Fusion rose',1]]}
] as const;
export function baskets(products:Item[]){
 return recipes.flatMap(({cap,name,items})=>{
  const lines=items.flatMap(([slug,label,qty])=>{
   const product=products.find(p=>p.slug===slug&&!p.expired);
   const cents=unit(product?.price);
   return cents?[{slug,label,qty,cents}]:[];
  });
  const total=lines.reduce((sum,l)=>sum+l.cents*l.qty,0);
  return lines.length===items.length && total<=cap ? [{name,cap,lines,total}]:[];
 });
}
export type Campaign={position:'hidden'|'top'|'after';startsAt:string;endsAt:string;title:string;conditions:string;first:string;validated:boolean;gift:string;threshold:string;exclusions:string;stacking:string};
export const blank:Campaign={position:'hidden',startsAt:'',endsAt:'',title:'',conditions:'',first:'',validated:false,gift:'',threshold:'',exclusions:'',stacking:''};
export function issue(c:Campaign,other=FEATURED_PARTNER){
 if(c.position==='hidden')return '';
 if(!['top','after'].includes(c.position)||c.validated!==true||!c.title.trim()||!c.conditions.trim())return 'Renseignez et validez les conditions.';
 const start=Date.parse(c.startsAt),end=Date.parse(c.endsAt);
 if(!(end>start))return 'Vérifiez les dates de la campagne.';
 if(other.active && start<=Date.parse(other.endsAt)&&end>=Date.parse(other.startsAt))return 'Conflit avec '+other.brandName+' · campagne existante conservée.';
 if(c.first&&(!/^[A-Z0-9_-]{2,30}$/.test(c.first)||c.first==='BONSMANIA'||!c.stacking.trim()))return 'Confirmez le cumul et le premier code.';
 if(c.gift && !(c.exclusions.trim()&&c.stacking.trim()&&c.threshold.trim()))return 'Précisez le seuil, les exclusions et le cumul du cadeau.';
 return '';
}
export function active(c:Campaign,now:number){
 return c.position!=='hidden'&&!issue(c)&&Date.parse(c.startsAt)<=now&&now<Date.parse(c.endsAt);
}
export const campaignId=(c:Campaign)=>'prozis-'+Date.parse(c.startsAt);
export function publicFields(value:Record<string,unknown>):Campaign {
 const result={...blank};
 for(const k of Object.keys(blank) as (keyof Campaign)[]){
  if(k!=='validated'&&typeof value[k]==='string')Object.assign(result,{[k]:value[k].trim().slice(0,350)});
 }
 result.validated=value.validated===true;
 return result;
}
