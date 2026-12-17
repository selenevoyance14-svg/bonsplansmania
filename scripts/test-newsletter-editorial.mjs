import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const dir=await mkdtemp(join(tmpdir(),'bpm-editorial-'));
try {
 const out=join(dir,'editorial.mjs');
 await build({entryPoints:['workers/newsletter/src/editorial.ts'],outfile:out,bundle:true,platform:'node',format:'esm'});
 const {selectNewsletterArticles:select,isNewsletterDay:day,buildNewsletterHTML:html,newsletterSubject}=await import(pathToFileURL(out));
 const article=(n,category='bon-plan')=>({title:`Offre ${n}`,url:`/article/${n}`,description:'Une découverte & ses conditions',image:'/image.jpg',category});
 const feed=[...Array.from({length:8},(_,i)=>article(i)),article('concours','concours')];
 const saturday=Date.UTC(2026,11,19,7);
 assert(day(saturday));
 const special=select(feed,[],saturday);
 assert.equal(special.length,5);
 assert.match(special[0].title,/Carrefour et Market/);
 assert.equal(select([...feed,special[0]],[],saturday).filter(a=>a.url===special[0].url).length,1);
 assert.equal(select(feed,[],saturday+86400000)[0].url,feed[0].url);
 assert.equal(select(feed,[special[0].url],saturday)[0].url,feed[0].url);
 const selected=select(feed,['/article/0']);
 assert.equal(selected.length,5);assert(!selected.some(a=>a.url==='/article/0'));assert.equal(selected[4].category,'concours');
 assert.equal(select([article(1),article(1)]).length,1);
 assert.equal(select([{...article(1),image:'/placeholder.svg'}]).length,0);
 assert.equal(select(feed,feed.map(a=>a.url)).length,0);
 for(let i=0;i<70;i++){const t=Date.UTC(2026,10,27+i,7);assert.notEqual(day(t),day(t+86400000));assert.equal(day(t),day(t+2*86400000));}
 const rendered=html(selected,'https://bonsplansmania.fr');
 const imageCases=html([
  {...article('local'),image:'/images/articles/photo.jpg'},
  {...article('merchant'),image:'https://images.merchant.example/product.jpg?w=680&h=680'},
  {...article('unsafe'),image:'javascript:alert(1)'},
  {...article('vector'),image:'https://images.merchant.example/photo.svg'},
 ],'https://bonsplansmania.fr');
 assert(imageCases.includes('src="https://bonsplansmania.fr/images/articles/photo.jpg"'));
 assert(imageCases.includes('src="https://images.merchant.example/product.jpg?w=680&amp;h=680"'));
 assert.equal((imageCases.match(/<img /g)||[]).length,2);
 assert(!imageCases.includes('src="https://bonsplansmania.fr"'));
 assert(rendered.includes('{{UNSUB_URL}}'));assert(!rendered.includes('Mes%20envies'));assert(!rendered.includes('Vous préférez recevoir'));assert(rendered.includes('À très vite,'));assert(!rendered.includes('semaine'));assert(rendered.includes('&amp;'));assert(rendered.includes('width:100%;max-width:600px'));assert(!newsletterSubject([article(1)]).includes('0 autres'));
 await writeFile('/private/tmp/bpm-newsletter-modele.html',rendered);
 console.log('OK : cadence sur 70 jours, dédoublonnage, cinq offres, concours, images, désabonnement et modèle responsive. Aucun e-mail envoyé.');
} finally { await rm(dir,{recursive:true,force:true}); }
