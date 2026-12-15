import {createHash} from "node:crypto";
import assert from "node:assert/strict";
import matter from "gray-matter";
import { reviewDeal, offerHasEnded, validOfferEnd } from "../src/lib/deal-archive";
import { isEffectivelyExpired } from "../src/lib/articles";
import { updateArticle } from "../functions/_shared/deal-update";
import { onRequestPost,onRequestGet } from "../functions/api/admin/deal-action";
import { createSessionCookie } from "../functions/api/admin/_auth";

async function main() {
// Keep the initial state fixed even after the real LITCHI10 article has been archived.
const litchiSource = `---
title: "Code LITCHI10"
category: "bon-plan"
date: "2026-11-21"
updated: "2026-11-25"
endDate: "2026-12-06"
offerEndConfirmed: true
offerEndReason: "Fin de validité annoncée au 6 décembre 2026 inclus"
offerEndSource: "https://example.org/litchi"
published: true
remount: false
---
Article de test`;
const litchi = matter(litchiSource).data;
for (const instant of ["2026-12-05T23:00:00Z", "2026-12-06T22:59:59.999Z"]) assert.equal(reviewDeal(litchi, undefined, new Date(instant)).group, "active");
assert.equal(reviewDeal(litchi, undefined, new Date("2026-12-06T23:00:00Z")).group, "archive");
assert.equal(reviewDeal({ endDate: "2026-01-01" }).group, "review");
assert.equal(reviewDeal({ ...litchi, offerEndConfirmed: false }).group, "review");
assert.equal(reviewDeal(litchi, { ok: false, status: 403 }, new Date("2026-12-07T12:00Z")).group, "review");
assert.equal(reviewDeal(litchi, { error: "network" }, new Date("2026-12-07T12:00Z")).group, "review");
assert.equal(validOfferEnd("2026-02-30"), false);
assert.equal(validOfferEnd("2026-12-06T23:59:00"), false);
assert.equal(offerHasEnded("2026-06-01", new Date("2026-06-01T21:59:59Z")), false);
assert.equal(offerHasEnded("2026-06-01", new Date("2026-06-01T22:00:00Z")), true);
assert.equal(offerHasEnded("2026-12-06T14:00:00+01:00", new Date("2026-12-06T13:00:01Z")), true);
const source = litchiSource.replace('2026-12-06"', '2020-12-06"').replace('published: true', 'published: true\nfeatured: true');
const archived = updateArticle(source, "archive");
const restored = updateArticle(archived, "restore");
assert.equal(isEffectivelyExpired(matter(source).data as never), false, "A past date must not archive an offer automatically");
assert.equal(isEffectivelyExpired(matter(archived).data as never), true);
assert.equal(isEffectivelyExpired(matter(restored).data as never), false);
assert.equal(matter(restored).data.featured, true);
assert.equal(matter(restored).data.date, litchi.date);
assert.equal(matter(restored).data.remount, false);
assert.equal(matter(restored).content, matter(source).content);

// Exercise the real authenticated endpoint with a completely in-memory GitHub.
const originalFetch = globalThis.fetch;
const env = { ADMIN_PASSWORD: "preview", ADMIN_SESSION_SECRET: "preview-only-secret", GITHUB_TOKEN: "preview-not-a-real-token" };
const cookie = (await createSessionCookie(env)).split(";")[0];
const files = new Map([["content/valid-one.mdx", source], ["content/valid-two.mdx", source], ["content/no-date.mdx", source.replace(/offerEndConfirmed: true/, "offerEndConfirmed: false")]]);
let writes = 0, headReads = 0, conflict = false, reachable = true;
const statePath="data/cockpit-related-status.json";
files.set(statePath,JSON.stringify({version:1,changes:{}}));
let tree: Array<{path: string; content: string}> = [];
let loseReply=false;
globalThis.fetch = async (input, init) => {
 const url = new URL(String(input));
 if (url.hostname !== "api.github.com") return new Response("", { status: reachable ? 200 : 403 });
 const path = url.pathname.replace('/repos/selenevoyance14-svg/bonsplansmania', '');
 const body = init?.body ? JSON.parse(String(init.body)) : {};
 if (path === '/git/ref/heads/main') return Response.json({ object: { sha: conflict && ++headReads > 1 ? 'other-head' : 'head' } });
 if (path === '/contents/public/related-articles.json') throw new Error("Un archivage ne doit pas télécharger le catalogue");
 if (path === '/contents/'+statePath) return Response.json(JSON.parse(files.get(statePath)!));
 if (path.startsWith('/contents/')) { const source = files.get(decodeURIComponent(path.slice(10))); return source ? Response.json({ content: btoa(unescape(encodeURIComponent(source))) }) : Response.json({}, {status:404}); }
 if (path === '/git/commits/head') return Response.json({tree:{sha:'base-tree'}});
 if (path === '/git/trees') {tree=body.tree;return Response.json({sha:'new-tree'});}
 if (path === '/git/commits') return Response.json({sha:'preview-commit'});
 if (path === '/git/refs/heads/main') {
   assert.equal(body.force,false);
   writes++;
   for(const row of tree)files.set(row.path,row.content);
   if(loseReply)throw new Error("Erreur réseau après acceptation");
   return Response.json({});
 }
 throw new Error('Unexpected mocked route '+path);
};
async function post(changes: unknown[], confirmed = true) {
 const request = new Request('http://localhost/api/admin/deal-action', {method:'POST',headers:{Cookie:cookie,Origin:'http://localhost','Content-Type':'application/json'},body:JSON.stringify({changes,confirmed})});
 return onRequestPost({request,env} as never);
}
async function status(slug:string,authorized=true){
 const request=new Request("http://localhost/api/admin/deal-action?slug="+encodeURIComponent(slug),{headers:{Cookie:authorized?cookie:"",Origin:"http://localhost"}});
 return onRequestGet({request,env} as never);
}
try {
 assert.equal((await status("valid-one",false)).status,401);
 assert.equal((await status("..")).status,400);
 assert.equal((await (await status("valid-one")).json() as {archived:boolean}).archived,false);
 assert.equal(writes,0);
 assert.equal((await post([{slug:'valid-one',action:'archive'}],false)).status,400);assert.equal(writes,0);
 assert.equal((await post([{slug:'valid-one',action:'archive'},{slug:'no-date',action:'archive'}])).status,502);assert.equal(writes,0);
 reachable=false;assert.equal((await post([{slug:'valid-one',action:'archive'}])).status,502);assert.equal(writes,0);reachable=true;
 conflict=true;headReads=0;assert.equal((await post([{slug:'valid-one',action:'archive'}])).status,502);assert.equal(writes,0);conflict=false;
 const result=await post([{slug:'valid-one',action:'archive'},{slug:'valid-two',action:'archive'}]);assert.equal(result.status,200);assert.equal(writes,1);
 assert.equal(JSON.parse(files.get(statePath)!).changes['valid-one'].expired, true);
 for(const source of [...files.values()].slice(0,2))assert.equal(isEffectivelyExpired(matter(source).data as never),true);
 assert.equal((await post([{slug:'valid-one',action:'restore'}])).status,200);
 assert.equal(isEffectivelyExpired(matter(files.get('content/valid-one.mdx')!).data as never),false);
 assert.equal(isEffectivelyExpired(matter(files.get('content/valid-two.mdx')!).data as never),true);
 assert.equal(JSON.parse(files.get(statePath)!).changes['valid-one'].expired, false);
 const before = matter(files.get('content/valid-one.mdx')!).data;
 assert.equal((await post([{slug:'valid-one',action:'update',price:'12,30 €'}])).status,200);
 const after = matter(files.get('content/valid-one.mdx')!).data;
 assert.equal(after.price, '12,30 €');
 assert.equal(after.updated, before.updated);
 assert.equal(after.date, before.date);
 assert.equal(after.remount, before.remount);
 // Test the one-article path without touching any live site, merchant, draft, or batch.
 const original='---\ntitle: "Mon concours"\ncategory: "concours"\npublished: true\ndate: "2026-11-30"\naffiliateUrl: "https://example.org/concours"\nfeatured: true\n---\nCorps inchangé';
 files.set("content/jeu-inconnu.mdx",original);
 const closure={verifiedAt:new Date().toISOString(),reason:"contest",source:"destination",confirmedSource:true,
   version:createHash("sha256").update(original).digest("hex").slice(0,24)};
 const one={slug:"jeu-inconnu",action:"archive",closure};
 const startWrites=writes;
 assert.equal((await post([one],false)).status,400);
 assert.equal((await post([one,{slug:"valid-one",action:"update"}])).status,400);
 assert.equal((await post([{...one,action:"raise"}])).status,400);
 assert.equal((await post([{...one,price:"1 €"}])).status,400);
 for(const reason of ["stock","link","test","uncertain"]){
   assert.equal((await post([{...one,closure:{...closure,reason}}])).status,502);
 }
 assert.equal((await post([{...one,closure:{...closure,confirmedSource:false}}])).status,502);
 assert.equal((await post([{...one,closure:{...closure,version:"wrong"}}])).status,502);
 assert.equal(writes,startWrites);
 assert.equal((await post([one])).status,200);
 assert.equal(writes,startWrites+1);
 const ended=matter(files.get("content/jeu-inconnu.mdx")!);
 assert.equal(ended.data.expired,true);
 assert.equal(ended.data.archiveReason,"Concours terminé");
 assert.equal(ended.data.archiveCheckedAt,closure.verifiedAt);
 assert.equal(ended.data.endDate,undefined);
 assert.equal(ended.data.affiliateUrl,"https://example.org/concours");
 assert.equal(ended.data.date,"2026-11-30");
 assert.equal(ended.content,matter(original).content);
 assert.equal((await post([one])).status,502);
 assert.equal(writes,startWrites+1);
 assert.equal((await post([{slug:one.slug,action:"restore"}])).status,200);
 assert.equal(matter(files.get("content/jeu-inconnu.mdx")!).data.expired,false);
 // A single editorial withdrawal can precede a published deadline. Never invent merchant evidence.
 const early=original.replace('category: "concours"','category: "bon-plan"\nendDate: "2099-12-18"\nprice: "34,32 €"');
 files.set("content/diffuseur.mdx",early);
 const withdrawal={slug:"diffuseur",action:"archive",closure:{reason:"editorial",source:"editorial",
   verifiedAt:new Date().toISOString(),confirmedWithdrawal:true,version:createHash("sha256").update(early).digest("hex").slice(0,24)}};
 const beforeWithdrawal=writes;
 assert.equal((await post([withdrawal],false)).status,400);
 assert.equal((await post([withdrawal,{slug:"valid-two",action:"restore"}])).status,400);
 for(const override of [{confirmedWithdrawal:false},{version:"wrong"},{reason:"stock"},{reason:"removed"},{source:"destination"},{confirmedSource:true}]){
   assert.equal((await post([{...withdrawal,closure:{...withdrawal.closure,...override}}])).status,502);
 }
 assert.equal(writes,beforeWithdrawal);
 reachable=false;
 assert.equal((await post([withdrawal])).status,200);
 const archived=matter(files.get("content/diffuseur.mdx")!);
 assert.equal(archived.data.expired,true);
 assert.equal(archived.data.archiveReason,"Retrait décidé par la rédaction");
 assert.equal(archived.data.archiveEvidenceField,"editorial");
 assert.equal(archived.data.offerEndConfirmed,undefined);
 for(const prop of ["endDate","price","affiliateUrl","date","updated"])assert.equal(archived.data[prop],matter(early).data[prop]);
 assert.equal(archived.content,matter(early).content);
 assert.equal((await post([withdrawal])).status,502);
 assert.equal(writes,beforeWithdrawal+1);
 assert.equal((await post([{slug:"diffuseur",action:"restore"}])).status,200);
 assert.equal(matter(files.get("content/diffuseur.mdx")!).data.expired,false);
 const sourceAgain=files.get("content/diffuseur.mdx")!;
 const currentVersion=createHash("sha256").update(sourceAgain).digest("hex").slice(0,24);
 const writesBefore=writes;
 loseReply=true;
 const failed=await post([{...withdrawal,closure:{...withdrawal.closure,version:currentVersion}}]);
 assert.equal(failed.status,502);
 assert.equal(writes,writesBefore+1);
 assert.deepEqual(tree.map(t=>t.path),["content/diffuseur.mdx",statePath]);
 const checked=await status("diffuseur");
 assert.equal(checked.headers.get("Cache-Control"),"no-store");
 assert.equal((await checked.json() as {archived:boolean}).archived,true);
 assert.equal(writes,writesBefore+1,"La vérification ne doit jamais republier");
 console.log('PASS : limite Paris hiver/été, dates inconnues, liens inaccessibles, confirmation, lot atomique, conflit Git, archivage, conservation et restauration.');
} finally { globalThis.fetch=originalFetch; }
}
void main();
