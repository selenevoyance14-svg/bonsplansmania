import test from 'node:test';
import assert from 'node:assert/strict';
import { below, discovery, season } from '../src/lib/gift-discovery';
import type { Gift } from '../src/lib/gift-engine';
const now=Date.parse('2026-11-29T12:00:00Z');
const gift:Gift={image:'/images/test.jpg',alt:'Produit',merchant:'Marchand',href:'/article/test',go:'/go/test',title:'LEGO cadeau',description:'',interests:['Jouets'],audiences:[],occasions:[],minAge:6,adultOnly:false,id:'one',brand:'LEGO',price:10,reference:20,referenceKind:'Prix conseillé',checked:'2026-11-29',published:'2026-11-28'};
test('budget collections are strictly below their cap and exclude unknown prices',()=>assert.deepEqual(below([gift,{...gift,id:'two',price:9.99},{...gift,id:'three',price:null}],10).map(g=>g.id),['two']));
test('expired observations never enter discovery or trend counts',()=>{const d=discovery([gift,{...gift,id:'old',checked:'2026-10-01'}],now);assert.equal(d.live.length,1);assert.equal(d.counts.get('LEGO'),1);assert.equal(d.deals.length,1);});
test('season changes throughout year',()=>{assert.equal(season(now).occasion,'Noël');assert.equal(season(Date.parse('2027-02-01')).occasion,'Saint-Valentin');assert.equal(season(Date.parse('2027-06-01')).occasion,'Fête des Pères');});
test('trend is based on recent publications, with one product per identified brand',()=>{
 const d=discovery([gift,{...gift,id:'two'}, {...gift,id:'unknown',brand:'Autres marques'}, {...gift,id:'future',brand:'Future',published:'2027-01-01'}, {...gift,id:'archive',brand:'Archive',published:'2026-01-01'}],now);
 assert.equal(d.counts.get('LEGO'),2);assert.equal(d.trend.length,1);assert.equal(d.trend[0].brand,'LEGO');assert(!d.counts.has('Future'));assert(!d.counts.has('Archive'));
});
test('promotions rank by percentage and require a documented reference',()=>{
 const d=discovery([gift,{...gift,id:'bigger',price:50,reference:200},{...gift,id:'unverified',price:1,referenceKind:null}],now);
 assert.deepEqual(d.deals.map(g=>g.id),['bigger','one']);
});
