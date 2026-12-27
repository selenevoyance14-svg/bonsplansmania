import {json} from "../api/admin/_auth";
import {merchantDestination} from "./merchant-destination";
import {type CustomWatch,watchLimit} from "../../src/lib/price-watch";

export type Storage={
  get(key:string):Promise<string|null>;
  put(key:string,text:string,opts?:{expirationTtl:number}):Promise<void>;
};
const key="cockpit:watch-list:v1";
export async function listWatches(db:Storage):Promise<CustomWatch[]> {
  return JSON.parse(await db.get(key)??"[]");
}
export async function changeWatch(request:Request,db:Storage){
  const origin=new URL(request.url).origin;
  if(request.headers.get("Origin")!==origin||request.headers.get("Content-Type")!=="application/json")
    return json({error:"Origine ou format invalide."},403);
  const text=await request.text();
  if(text.length>3000)return json({error:"Lien trop long."},400);
  const body=JSON.parse(text);
  let watches=await listWatches(db);
  if(body?.revision!==watches.map(w=>w.slug).join(","))return json({error:"Liste modifiée. Actualise avant de réessayer."},409);
  if(request.method==="DELETE"){
    watches=watches.filter(w=>w.slug!==body.slug);
  }else{
    if(watches.length>=watchLimit)return json({error:"Limite de suivi atteinte."},400);
    const title=typeof body.title==="string"?body.title.trim():"";
    const url=typeof body.url==="string"&&body.url.length<=1800?merchantDestination(body.url):undefined;
    if(!url||url.href.length>1800||Array.from(url.searchParams.keys()).some(k=>/token|password|session|email|auth|secret/i.test(k)))
      return json({error:"Utilise une fiche produit publique HTTPS d’une enseigne compatible, sans lien court ni connexion."},400);
    if(title.length<4||title.length>150)return json({error:"Indique le nom précis du produit."},400);
    if(watches.some(w=>w.url===url.href))return json({error:"Cette fiche est déjà suivie."},409);
    const version=crypto.randomUUID().replaceAll("-","").slice(0,20);
    watches.push({slug:"veille-"+version,version,title,url:url.href,merchant:url.hostname.replace(/^www\./,"")});
  }
  await db.put(key,JSON.stringify(watches));
  return json({watches});
}
