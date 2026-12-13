import { isAuthenticated,json,sameOrigin,type AdminEnv } from './admin/_auth';
import { blank,issue,publicFields } from '../../src/lib/prozis';

type Env=AdminEnv & {PROZIS_CAMPAIGNS?:{get:(key:string)=>Promise<string|null>;put:(key:string,value:string)=>Promise<void>}};
export async function handle(request:Request,env:Env,now=Date.now()){
 const admin=new URL(request.url).searchParams.has('admin')||request.method!=='GET';
 if(admin&&(!sameOrigin(request)||!await isAuthenticated(request,env)))return json({error:'Connexion requise'},401);
 const db=env.PROZIS_CAMPAIGNS;
 if(!db)return admin?json({authenticated:true,error:'Stockage privé non configuré. Aperçu uniquement.'},503):json(blank);
 const saved=JSON.parse(await db.get('campaign')||'{}');
 const c=publicFields(saved);
 if(request.method==='GET'){
  if(admin)return json({campaign:c,error:issue(c),checked:saved.checked});
  return json(!issue(c)&&now<Date.parse(c.endsAt)?(Date.parse(c.startsAt)<=now?c:{...blank,startsAt:c.startsAt}):blank);
 }
 if(request.method!=='POST'||!request.headers.get('content-type')?.startsWith('application/json'))return json({error:'Requête non valide'},400);
 const input=await request.json().catch(()=>null) as Record<string,unknown>|null;
 if(!input)return json({error:'Formulaire incomplet'},400);
 const next=publicFields(input);
 const conflict=issue(next);
 if(conflict)return json({error:conflict},409);
 if(next.position!=='hidden'&&(!(Date.parse(next.endsAt)>now)||typeof input.proof!=='string'||!input.proof.trim()))return json({error:'Preuve ou période invalide'},400);
 if(next.position!=='hidden'&&c.position!=='hidden'&&c.startsAt!==next.startsAt&&Date.parse(c.endsAt)>now&&Date.parse(next.startsAt)<Date.parse(c.endsAt)&&Date.parse(next.endsAt)>Date.parse(c.startsAt))return json({error:'Une campagne est déjà programmée. Elle est conservée.'},409);
 const checked=new Date(now).toISOString();
 const entry={...next,proof:String(input.proof||'').slice(0,1000),checked};
 await db.put('evidence:'+checked,JSON.stringify(entry));
 await db.put('campaign',JSON.stringify(entry));
 return json({checked});
}
export const onRequest:PagesFunction<Env>=({request,env})=>handle(request,env);
