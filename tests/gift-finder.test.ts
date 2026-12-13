import test from 'node:test';
import assert from 'node:assert/strict';
import { ageInYears, giftLabel, priceForBudget, referenceFor } from '../src/lib/gift-details';
import { guideRows } from '../src/lib/gift-guide-rows';
import { readList } from '../src/lib/gift-engine';
import { searchGifts } from '../src/lib/gift-shopping';

const date='2026-12-13';
const now=Date.parse(date+'T12:00:00Z');
const rows=[
  'Relevé du 13 décembre 2026',
  '| Jouet et marchand | Âge indiqué | Prix hors port | Référence |',
  '|---|---|---|---|',
  '| [Freddie · Amazon](/go/freddie) | Naissance | 13,55 € | 21,99 € |',
  '| [Pyramide · Amazon](/go/pyramide) | 6 mois | 15,80 € | 16,90 € |',
  '| [Sophie · Carrefour](/go/sophie) | Naissance | À vérifier en magasin | 10 € |',
  '| [Livre · Amazon](/go/livre) | 6 mois | 20 € | 22 € |'
].join('\n');
const parse=(s:string)=>guideRows('guide-bebe',date,s,['Bébé','Jouets']);
const gifts=parse(rows);
const ids=(query:string)=>searchGifts(gifts,query,now).results.map(g=>g.id).sort();

test('une marque qui est aussi le marchand ne se répète pas',()=>{
  assert.equal(giftLabel({brand:'CLARINS',merchant:'Clarins'}),'CLARINS');
  assert.equal(giftLabel({brand:'Beauty of Joseon',merchant:'YesStyle'}),'Beauty of Joseon · YesStyle');
});
test('les prix conditionnels ne servent pas à respecter un budget',()=>{
  assert.equal(priceForBudget('53,60 € si NOELPLAYMO26 est accepté','Caserne'),null);
  assert.equal(priceForBudget('19,99 €','Jeu avec le code PROMO'),null);
  assert.equal(priceForBudget('17 €','Jouet dès 4 ans'),17);
  assert.equal(priceForBudget('dès 8 €','Sélection'),null);
});
test('la référence doit être liée à son propre montant',()=>{
  const text='| Ancien prix affiché | 69 € |\n| Prix le plus bas sur 30 jours | 49 € |';
  assert.equal(referenceFor('69 €',text),'Ancien prix affiché');
  assert.equal(referenceFor('49 €',text),'Référence 30 jours');
  assert.equal(referenceFor('65 €',text),null);
});
test('âge exprimé en mois, naissance et minimums contradictoires',()=>{
  assert.equal(ageInYears('Dès la naissance'),0);
  assert.equal(ageInYears('Dès 6 mois'),0.5);
  assert.equal(ageInYears('Dès 2 ans. Ne convient pas aux moins de trois ans.'),null);
  assert.equal(ageInYears('Dès 2 ans puis dès 5 ans.'),null);
});
test('un guide non daté, une colonne inconnue ou un lien externe restent exclus',()=>{
  assert.equal(parse(rows.replace('13 décembre','12 décembre')).length,0);
  assert.equal(parse(rows.replace('Prix hors port','Valeur annoncée')).length,0);
  assert(!parse(rows.replace('/go/freddie','https://example.com')).some(g=>g.id==='guide-freddie'));
});
test('une idée dans un guide renvoie à la lecture, sans remise calculée',()=>{
  assert.equal(gifts.length,4);
  assert(gifts.every(g=>g.go===g.href&&g.href==='/article/guide-bebe'&&g.reference===null));
  assert.equal(gifts.find(g=>g.id==='guide-sophie')?.price,null);
});
test('deux et six mois donnent des idées différentes, un prix inconnu est exclu',()=>{
  assert.deepEqual(ids('cadeau bébé 2 mois à moins de 20e'),['guide-freddie']);
  assert.deepEqual(ids('bébé 6 mois à moins de 20 €'),['guide-freddie','guide-pyramide']);
  assert.deepEqual(ids('bébé 6 mois maximum 20 euros'),['guide-freddie','guide-livre','guide-pyramide']);
  assert.deepEqual(ids('bébé 6 mois moins de 15,80 €'),['guide-freddie']);
});
test('les âges, prix et dates ne sont pas relâchés après une recherche vide',()=>{
  assert.deepEqual(ids('bébé 2 mois moins de 5 €'),[]);
  assert.deepEqual(ids('bébé 123 mois'),[]);
  assert.equal(searchGifts(gifts,'bébé 6 mois',now+8*86400000).results.length,0);
});
test('une idée de guide sans vignette reste dans une liste restaurée',()=>{
  const first=gifts[0];
  const saved={...first,giftId:first.id,estimate:first.price,selected:true};
  const data={version:1,people:[{id:'p',name:'Camille',budget:20,items:[saved,{...saved,giftId:'guide-2',href:'https://example.com'}]}]};
  assert.equal(readList(JSON.stringify(data)).people[0].items.length,1);
});
