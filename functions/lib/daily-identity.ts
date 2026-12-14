import publicKeys from "./actions-jwks.json";

// Only the scheduled job in the production repository may replace the private report.
const issuer="https://token.actions.githubusercontent.com";
const repo="selenevoyance14-svg/bonsplansmania";
const workflow=repo+"/.github/workflows/controle-marchands.yml@refs/heads/main";
const audience="https://bonsplansmania.fr/api/admin/merchant-daily";
function decode(data:string){
  const base64=data.replace(/-/g,"+").replace(/_/g,"/");
  return Uint8Array.from(atob(base64.padEnd(Math.ceil(base64.length/4)*4,"=")),c=>c.charCodeAt(0));
}
function unpack(data:string){return JSON.parse(new TextDecoder().decode(decode(data)))}
type KeySet={keys:(JsonWebKey&{kid?:string})[]};
type Snapshot=KeySet&{fetchedAt:number};

async function signingKeys(now:number,fetcher:typeof fetch,cache:Snapshot){
  try{
    const response=await fetcher(issuer+"/.well-known/jwks",{
      headers:{Accept:"application/json","User-Agent":"BonsPlansMania/1.0"},
      redirect:"error",signal:AbortSignal.timeout(5000)
    });
    if(response.ok){
      const live=await response.json() as KeySet;
      // An authoritative answer is final, even when a key was removed.
      return Array.isArray(live.keys)?live.keys:[];
    }
  }catch{ /* The issuer may be unreachable from this edge location. */ }
  const age=now-cache.fetchedAt;
  return age>=0&&age<7*86400000?cache.keys:undefined;
}

export async function identityStatus(request:Request,now:number,fetcher:typeof fetch=fetch,cache:Snapshot=publicKeys){
  const auth=request.headers.get("Authorization");
  if(!auth?.startsWith("Bearer ")||auth.length>12000)return "credential";
  let stage="format";
  try{
    const parts=auth.slice(7).split(".");
    if(parts.length!==3)return stage;
    const [head,body,signature]=parts;
    const header=unpack(head),claims=unpack(body),seconds=now/1000;
    if(header.alg!=="RS256"||typeof header.kid!=="string"||claims.iss!==issuer)return "issuer";
    if(![claims.aud].flat().includes(audience))return "audience";
    if(claims.repository!==repo||String(claims.repository_id)!=="1189310183")return "repository";
    if(claims.workflow_ref!==workflow||claims.ref!=="refs/heads/main")return "workflow";
    if(claims.job_workflow_ref&&claims.job_workflow_ref!==workflow)return "caller";
    if(!["schedule","workflow_dispatch","push"].includes(claims.event_name))return "event";
    const {exp,iat,nbf}=claims;
    if(!Number.isFinite(exp)||exp<=seconds||!Number.isFinite(iat)||iat>seconds+30||
      iat<seconds-900||nbf>seconds+30||exp>seconds+900)return "lifetime";
    stage="keys-unavailable";
    const keys=await signingKeys(now,fetcher,cache);
    if(!keys)return stage;
    const jwk=keys.find(k=>k.kid===header.kid&&k.kty==="RSA"&&(!k.alg||k.alg==="RS256")&&(!k.use||k.use==="sig"));
    if(!jwk?.n||!jwk.e)return "key-id";
    stage="key-import";
    const key=await crypto.subtle.importKey("jwk",{kty:"RSA",n:jwk.n,e:jwk.e,alg:"RS256",ext:true},{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["verify"]);
    stage="signature";
    return await crypto.subtle.verify("RSASSA-PKCS1-v1_5",key,decode(signature),new TextEncoder().encode(head+"."+body))?"ok":stage;
  }catch{return stage}
}
export async function allowedJob(request:Request,now:number,fetcher:typeof fetch=fetch){
  return (await identityStatus(request,now,fetcher))==="ok";
}
