import assert from 'node:assert/strict';
import test from 'node:test';
import { emptyProfile, recommend, type Gift } from '../src/lib/gift-engine';
import { searchGifts, shoppingCollections, giftCoverage, similarCollections } from '../src/lib/gift-shopping';
const now=Date.parse('2026-11-30T12:00:00Z');
const base:Gift={id:'game',title:'LEGO Disney Stitch',description:'Cadeau pour adolescent',brand:'LEGO',checked:'2026-11-30',published:'2026-11-30',price:20,reference:30,referenceKind:'Prix conseillé',image:'/images/gift.jpg',alt:'Produit',href:'/article/gift',go:'/go/gift',merchant:'Marchand',interests:['Jouets'],minAge:9,adultOnly:false,audiences:['Adolescent'],occasions:['Noël']};
const laundry:Gift={...base,id:'wash',title:'Lessive Ariel',description:'Lessive liquide',brand:'Ariel',interests:['Maison'],minAge:null,price:10,reference:1000};
test('ordinary household items are hidden everywhere except an explicit search',()=>{assert(!recommend([laundry],emptyProfile,now).length);assert(!shoppingCollections([laundry],now).length);assert.equal(searchGifts([laundry],'lessive moins de 30 €',now).results.length,1);assert(!searchGifts([laundry],'cadeau maison moins de 30 €',now).results.length);});
test('recipient and gift potential take precedence over the largest discount',()=>{const mower={...laundry,id:'mower',title:'Robot tondeuse jardin',description:'',brand:'Worx'};assert.equal(recommend([mower,base],{...emptyProfile,recipient:'Adolescent',age:'16'},now)[0].id,'game');});
test('girl 16 query recognises recipient, age, strict budget without assuming a passion',()=>{const r=searchGifts([base],'cadeau pour une fille de 16 ans à moins de 30 €',now);assert.equal(r.results[0].id,'game');assert.equal(r.profile.recipient,'Adolescent');assert.equal(r.profile.budget,'29.99');});
test('licences, themes and brand-budget collections are nonempty and source-based',()=>{const korean={...base,id:'cream',title:'Medicube crème visage',brand:'Medicube',interests:['Beauté'] as Gift['interests'],minAge:null};const c=shoppingCollections([base,korean],now);assert(c.some(c=>c.id==='licence-Stitch'));assert(c.some(c=>c.id==='kbeauty'));assert(c.some(c=>c.id==='brand-budget-LEGO-30'));assert(!c.some(c=>c.id==='montessori'));assert.equal(searchGifts([korean],'beauté coréenne',now).results.length,1);});
test('coverage includes missing themes while the public collections do not',()=>{assert(giftCoverage([base],now).some(r=>r.name.includes('Montessori')&&r.status==='Manquant'));assert(!shoppingCollections([base],now).some(c=>c.id==='montessori'));});
test('similar collections respect age and budget and never return empty suggestions',()=>{const c=shoppingCollections([base],now);const similar=similarCollections(c,'Stitch moins de 30 €',[base],now);assert(similar.length);assert(similar.every(c=>c.gifts.length&&c.gifts.every(g=>g.price!<30)));});
test('preschool toys do not enter a teenager search through a creative tag',()=>{const toy={...base,id:'preschool',title:'Play-Doh Disney Junior Empil’ Formes',description:'Coffret préscolaire dès deux ans',minAge:null,interests:['Jouets','Loisirs créatifs'] as Gift['interests']};assert.equal(searchGifts([toy],'cadeau fille 16 ans moins de 30 €',now).results.length,0);});
test('similar collections do not repeat the same product set',()=>{const c=shoppingCollections([base],now);const similar=similarCollections(c,'Stitch moins de 30 €',[base],now);assert.equal(similar.length,1);});
test('general kitchen equipment without an age is not suggested to a teenager',()=>{const pan={...base,id:'pan',title:'Poêle Tefal avec revêtement',description:'Cuisine du quotidien',minAge:null,interests:['Cuisine','Maison'] as Gift['interests']};assert.equal(searchGifts([pan],'cadeau fille 16 ans moins de 30 €',now).results.length,0);});
test('a precise search without an exact match can suggest compatible nearby collections',()=>{const clarins={...base,id:'clarins',title:'Calendrier Clarins',brand:'Clarins',interests:['Beauté'] as Gift['interests'],minAge:null};const c=shoppingCollections([clarins],now);const search=searchGifts([clarins],'coffret beauté Clarins',now);assert.equal(search.results.length,0);assert(similarCollections(c,'coffret beauté Clarins',[clarins],now).length>0);});
test('explicit girl recipient avoids products labelled exclusively for men without imposing interests',()=>{const mens={...base,id:'mens',title:'Boxers homme',audiences:['Homme'],interests:['Mode'] as Gift['interests'],minAge:null};const r=searchGifts([base,mens],'cadeau fille 16 ans moins de 30 €',now);assert.equal(r.profile.audience,'Femme');assert(!r.results.some(g=>g.id==='mens'));assert(r.results.some(g=>g.id==='game'));});
test('nearby beauty collections avoid unrequested baby or age universes',()=>{const skincare={...base,id:'cream',brand:'Clarins',title:'Calendrier Clarins',interests:['Beauté','Bébé'] as Gift['interests'],minAge:null};const c=shoppingCollections([skincare],now);const r=similarCollections(c,'coffret beauté Clarins',[skincare],now);assert(r.every(c=>c.id!=='world-Bébé'&&!c.id.startsWith('who-')&&!c.id.startsWith('age-')));});

test('adult recipients exclude child toys by default while explicit Barbie searches remain possible',()=>{
 const barbie:Gift={...base,id:'barbie',title:'Barbie Clara Casse-Noisette',brand:'Barbie',description:'Poupée dès 3 ans',minAge:3,audiences:[]};
 const beauty:Gift={...base,id:'beauty',title:'Coffret beauté Clarins',brand:'Clarins',description:'Soins visage',minAge:null,interests:['Beauté'],audiences:[]};
 for(const recipient of ['Femme','Homme','Maman','Papa']){
  assert.deepEqual(recommend([barbie,beauty],{...emptyProfile,recipient},now).map(g=>g.id),['beauty']);
 }
 assert.deepEqual(searchGifts([barbie,beauty],'femme',now).results.map(g=>g.id),['beauty']);
 assert.equal(searchGifts([barbie],'Barbie pour femme',now).results[0]?.id,'barbie');
 assert.equal(recommend([barbie],{...emptyProfile,recipient:'Enfant',age:'5'},now)[0]?.id,'barbie');
 const collector={...barbie,id:'collector',title:'LEGO collection adulte',brand:'LEGO',minAge:18};
 assert.equal(recommend([collector],{...emptyProfile,recipient:'Femme'},now)[0]?.id,'collector');
});
