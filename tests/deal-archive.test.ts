import assert from "node:assert/strict";
import fs from "node:fs";
import matter from "gray-matter";
import { reviewDeal, offerHasEnded, validOfferEnd } from "../src/lib/deal-archive";
import { isEffectivelyExpired } from "../src/lib/articles";
import { updateArticle } from "../functions/_shared/deal-update";
import { onRequestPost } from "../functions/api/admin/deal-action";
import { createSessionCookie } from "../functions/api/admin/_auth";

async function main() {
const litchiSource = fs.readFileSync("content/code-promo-carrefour-drive-litchi10-novembre-decembre-2026.mdx", "utf8");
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
let files = new Map([["content/valid-one.mdx", source], ["content/valid-two.mdx", source], ["content/no-date.mdx", source.replace(/offerEndConfirmed: true/, "offerEndConfirmed: false")]]);
let writes = 0, headReads = 0, conflict = false, reachable = true;
const blobs = new Map<string, string>(); let tree: Array<{path: string; sha: string}> = [];
globalThis.fetch = async (input, init) => {
 const url = new URL(String(input));
 if (url.hostname !== "api.github.com") return new Response("", { status: reachable ? 200 : 403 });
 const path = url.pathname.replace('/repos/selenevoyance14-svg/bonsplansmania', '');
 const body = init?.body ? JSON.parse(String(init.body)) : {};
 if (path === '/git/ref/heads/main') return Response.json({ object: { sha: conflict && ++headReads > 1 ? 'other-head' : 'head' } });
 if (path === '/contents/public/related-articles.json') return Response.json(JSON.parse(files.get('public/related-articles.json') || JSON.stringify({
   version: 1, articles: [{ slug: 'valid-one' }, { slug: 'valid-two' }]
 })));
 if (path.startsWith('/contents/')) { const source = files.get(decodeURIComponent(path.slice(10))); return source ? Response.json({ content: btoa(unescape(encodeURIComponent(source))) }) : Response.json({}, {status:404}); }
 if (path === '/git/commits/head') return Response.json({tree:{sha:'base-tree'}});
 if (path === '/git/blobs') { const sha = 'blob'+blobs.size; blobs.set(sha,body.content); return Response.json({sha}); }
 if (path === '/git/trees') {tree=body.tree;return Response.json({sha:'new-tree'});}
 if (path === '/git/commits') return Response.json({sha:'preview-commit'});
 if (path === '/git/refs/heads/main') {writes++;for(const row of tree)files.set(row.path,blobs.get(row.sha)!);return Response.json({});}
 throw new Error('Unexpected mocked route '+path);
};
async function post(changes: unknown[], confirmed = true) {
 const request = new Request('http://localhost/api/admin/deal-action', {method:'POST',headers:{Cookie:cookie,Origin:'http://localhost','Content-Type':'application/json'},body:JSON.stringify({changes,confirmed})});
 return onRequestPost({request,env} as never);
}
try {
 assert.equal((await post([{slug:'valid-one',action:'archive'}],false)).status,400);assert.equal(writes,0);
 assert.equal((await post([{slug:'valid-one',action:'archive'},{slug:'no-date',action:'archive'}])).status,502);assert.equal(writes,0);
 reachable=false;assert.equal((await post([{slug:'valid-one',action:'archive'}])).status,502);assert.equal(writes,0);reachable=true;
 conflict=true;headReads=0;assert.equal((await post([{slug:'valid-one',action:'archive'}])).status,502);assert.equal(writes,0);conflict=false;
 const result=await post([{slug:'valid-one',action:'archive'},{slug:'valid-two',action:'archive'}]);assert.equal(result.status,200);assert.equal(writes,1);
 assert.equal(JSON.parse(files.get('public/related-articles.json')!).articles[0].expired, true);
 for(const source of [...files.values()].slice(0,2))assert.equal(isEffectivelyExpired(matter(source).data as never),true);
 assert.equal((await post([{slug:'valid-one',action:'restore'}])).status,200);
 assert.equal(isEffectivelyExpired(matter(files.get('content/valid-one.mdx')!).data as never),false);
 assert.equal(isEffectivelyExpired(matter(files.get('content/valid-two.mdx')!).data as never),true);
 assert.equal(JSON.parse(files.get('public/related-articles.json')!).articles[0].expired, false);
 const before = matter(files.get('content/valid-one.mdx')!).data;
 assert.equal((await post([{slug:'valid-one',action:'update',price:'12,30 €'}])).status,200);
 const after = matter(files.get('content/valid-one.mdx')!).data;
 assert.equal(after.price, '12,30 €');
 assert.equal(after.updated, before.updated);
 assert.equal(after.date, before.date);
 assert.equal(after.remount, before.remount);
 console.log('PASS : limite Paris hiver/été, dates inconnues, liens inaccessibles, confirmation, lot atomique, conflit Git, archivage, conservation et restauration.');
} finally { globalThis.fetch=originalFetch; }
}
void main();
