// Only the scheduled job in the production repository may replace the private report.
const issuer="https://token.actions.githubusercontent.com";
const repo="selenevoyance14-svg/bonsplansmania";
const workflow=repo+"/.github/workflows/controle-marchands.yml@refs/heads/main";
const audience="https://bonsplansmania.fr/api/admin/merchant-daily";
function decode(data:string){
  const base64=data.replace(/-/g,"+").replace(/_/g,"/");
  return Uint8Array.from(atob(base64),c=>c.charCodeAt(0));
}
function unpack(data:string){return JSON.parse(new TextDecoder().decode(decode(data)))}
export async function allowedJob(request:Request,now:number,fetcher:typeof fetch=fetch){
  const auth=request.headers.get("Authorization");
  if(!auth?.startsWith("Bearer ")||auth.length>12000)return false;
  try{
    const parts=auth.slice(7).split(".");
    if(parts.length!==3)return false;
    const [head,body,signature]=parts;
    const header=unpack(head),claims=unpack(body),seconds=now/1000;
    if(header.alg!=="RS256"||typeof header.kid!=="string"||
      claims.iss!==issuer||claims.aud!==audience||claims.repository!==repo||claims.repository_id!=="1189310183"||
      claims.workflow_ref!==workflow||claims.ref!=="refs/heads/main"||
      (claims.job_workflow_ref&&claims.job_workflow_ref!==workflow)||
      !["schedule","workflow_dispatch","push"].includes(claims.event_name)||
      !Number.isFinite(claims.exp)||claims.exp<=seconds||!Number.isFinite(claims.iat)||
      claims.iat>seconds+30||claims.iat<seconds-600||claims.nbf>seconds+30)return false;
    const res=await fetcher(issuer+"/.well-known/jwks",{redirect:"error"});
    if(!res.ok)return false;
    const {keys}=await res.json() as {keys:(JsonWebKey&{kid?:string})[]};
    const jwk=keys.find(k=>k.kid===header.kid&&k.kty==="RSA"&&(!k.use||k.use==="sig"));
    if(!jwk)return false;
    const key=await crypto.subtle.importKey("jwk",jwk,{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["verify"]);
    return await crypto.subtle.verify("RSASSA-PKCS1-v1_5",key,decode(signature),new TextEncoder().encode(head+"."+body));
  }catch{return false}
}
