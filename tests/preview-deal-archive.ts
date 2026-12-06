/** Local-only preview. All GitHub requests are mocked; no production writes. */
import http from "node:http";
import fs from "node:fs";
import matter from "gray-matter";
import { onRequestPost } from "../functions/api/admin/deal-action";
import { createSessionCookie } from "../functions/api/admin/_auth";
import { isEffectivelyExpired } from "../src/lib/articles";

const fixturePath = "/private/tmp/bpm-admin-preview-fixtures.json";
const source = fs.readFileSync("content/code-promo-carrefour-drive-litchi10-novembre-decembre-2026.mdx", "utf8");
const slug = "code-promo-carrefour-drive-litchi10-novembre-decembre-2026";
const sources = new Map([
 [slug, source],
 ["preview-offre-terminee", source.replace(/LITCHI10/g,"PREVIEW").replace('endDate: "2026-12-06"','endDate: "2026-12-05"').replace(/^title:.*$/m,'title: "Offre témoin terminée"')],
 ["preview-date-inconnue", source.replace(/^endDate:.*$/m,'').replace('offerEndConfirmed: true','offerEndConfirmed: false').replace(/^title:.*$/m,'title: "Offre sans date fiable"')],
 ["preview-lien-inaccessible", source.replace('endDate: "2026-12-06"','endDate: "2026-12-05"').replace(/^title:.*$/m,'title: "Offre au lien inaccessible"')],
]);
let now = "2026-12-06T22:59:59.999Z";
function writeFixture() {
 const deals = [...sources].map(([slug, source]) => { const d = matter(source).data; return { ...d,slug,merchant:"Carrefour",price:"Code promo",status:slug.includes("inaccessible") ? "missing-link":"ok",onHomepage:false }; });
 fs.writeFileSync(fixturePath, JSON.stringify({deals,now}));
}
writeFixture();
const realFetch=globalThis.fetch;
const env={ADMIN_PASSWORD:"preview",ADMIN_SESSION_SECRET:"local-preview-only",GITHUB_TOKEN:"not-a-real-token"};
let blobs=new Map<string,string>(), tree: Array<{path:string;sha:string}>=[], writes=0;
async function mockFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
 const url=new URL(String(input));
 if(url.hostname!=="api.github.com") return new Response("",{status:200});
 const path=url.pathname.replace('/repos/selenevoyance14-svg/bonsplansmania','');const body=init?.body?JSON.parse(String(init.body)):{};
 if(path==='/git/ref/heads/main')return Response.json({object:{sha:'preview-head'}});
 if(path.startsWith('/contents/')){const slug=decodeURIComponent(path.slice(10)).replace(/^content\//,'').replace(/\.mdx$/,'');const s=sources.get(slug);return s?Response.json({content:Buffer.from(s).toString('base64')}):Response.json({},{status:404});}
 if(path==='/git/commits/preview-head')return Response.json({tree:{sha:'preview-base'}});
 if(path==='/git/blobs'){const sha='blob-'+blobs.size;blobs.set(sha,body.content);return Response.json({sha});}
 if(path==='/git/trees'){tree=body.tree;return Response.json({sha:'preview-tree'});}
 if(path==='/git/commits')return Response.json({sha:'preview-only-commit'});
 if(path==='/git/refs/heads/main'){writes++;for(const row of tree)sources.set(row.path.replace(/^content\//,'').replace(/\.mdx$/,''),blobs.get(row.sha)!);writeFixture();return Response.json({});}
 throw new Error('Forbidden preview network route '+url);
}
const escape=(s:string)=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
http.createServer(async(req,res)=>{
 try {
  const url=new URL(req.url!,"http://127.0.0.1:3112");
  if(url.pathname==='/api/admin/session'){res.setHeader('Content-Type','application/json');res.end(JSON.stringify({authenticated:true}));return;}
  if(url.pathname==='/__preview/day/6'||url.pathname==='/__preview/day/7'){now=url.pathname.endsWith('/7')?'2026-12-06T23:00:00.000Z':'2026-12-06T22:59:59.999Z';writeFixture();res.end('Preview date '+now);return;}
  if(url.pathname==='/__preview/state'){res.setHeader('Content-Type','application/json');res.end(JSON.stringify({writes,now,active:[...sources].filter(([,s])=>!isEffectivelyExpired(matter(s).data as never)).map(([slug])=>slug),archived:[...sources].filter(([,s])=>isEffectivelyExpired(matter(s).data as never)).map(([slug])=>slug)}));return;}
  if(url.pathname.startsWith('/article/')){const slug=url.pathname.slice(9),s=sources.get(slug);if(s){const d=matter(s).data;res.setHeader('Content-Type','text/html;charset=utf-8');res.end(`<html lang="fr"><title>Prévisualisation locale</title><p>Prévisualisation locale — aucune publication</p><h1>${escape(d.title)}</h1>${isEffectivelyExpired(d as never)?'<h2>Offre terminée</h2>':'<p>Offre active</p>'}<p>Article conservé à son adresse.</p><a href="/administration/bons-plans">Retour à l’administration</a></html>`);return;}}
  if(url.pathname==='/api/admin/deal-action'&&req.method==='POST'){
   const chunks=[];for await(const chunk of req)chunks.push(chunk);const raw=Buffer.concat(chunks).toString();
   const RealDate=Date;const instant=now;
   // The real endpoint uses the server clock. This local test clock is never sent by the production UI.
   globalThis.Date=class extends RealDate {constructor(...args: unknown[]){super(args.length ? args[0] as string : instant);}static now(){return RealDate.parse(instant);}} as DateConstructor;
   globalThis.fetch=mockFetch;
   try{const cookie=(await createSessionCookie(env)).split(';')[0];const response=await onRequestPost({request:new Request('http://127.0.0.1:3112/api/admin/deal-action',{method:'POST',headers:{Cookie:cookie,Origin:'http://127.0.0.1:3112','Content-Type':'application/json'},body:raw}),env} as never);res.writeHead(response.status,{'Content-Type':'application/json'});res.end(await response.text());}
   finally{globalThis.fetch=realFetch;globalThis.Date=RealDate;}
   return;
  }
  if(url.pathname.startsWith('/api/')){res.writeHead(404);res.end('No external API in preview');return;}
  const response=await realFetch('http://127.0.0.1:3111'+req.url);res.writeHead(response.status,{'Content-Type':response.headers.get('Content-Type')||'text/html'});res.end(Buffer.from(await response.arrayBuffer()));
 }catch(error){res.writeHead(500);res.end(String(error));}
}).listen(3112,'127.0.0.1',()=>console.log('Safe preview http://127.0.0.1:3112/administration/bons-plans; fixture '+fixturePath));
