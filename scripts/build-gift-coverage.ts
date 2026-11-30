import { giftPilot } from '../src/lib/gift-pilot';
import fs from 'node:fs';
import { getGiftCatalog } from '../src/lib/gift-catalog';
import { giftCoverage, shoppingCollections } from '../src/lib/gift-shopping';
const now=Date.now();const catalog=getGiftCatalog(now);const rows=giftCoverage(catalog.gifts,now);const folder='reports/gift-coverage';fs.mkdirSync(folder,{recursive:true});
fs.writeFileSync(folder+'/coverage.json',JSON.stringify({generatedAt:new Date(now).toISOString(),collections:shoppingCollections(catalog.gifts,now).length,rows},null,2)+'\n');
fs.writeFileSync(folder+'/coverage.md','# Univers cadeaux à enrichir\n\nActualisé le '+new Date(now).toLocaleDateString('fr-FR',{timeZone:'Europe/Paris'})+'. Comptage des produits récents, actifs et adaptés aux cadeaux. Zéro = aucun produit retenu actuellement ; moins de trois = couverture à enrichir. Les stocks marchands ne sont pas garantis. Les collections vides restent absentes du site. Les lignes Marques comptent le champ marque des fiches ; les licences sont comptées séparément. Une licence peut donc être couverte sous une autre marque fabricante.\n\n| Priorité | Univers ou marque | Type | Produits retenus |\n|---|---|---|---|\n'+rows.map(r=>`| ${r.status} | ${r.name} | ${r.kind} | ${r.count} |`).join('\n')+'\n');
console.log('Couverture cadeaux : '+rows.length+' univers suivis ; '+rows.filter(r=>r.count===0).length+' manquants.');

const pilot=giftPilot(getGiftCatalog(now,true).gifts,now);
fs.writeFileSync(folder+'/pilot.json',JSON.stringify(pilot,null,2)+'\n');
fs.writeFileSync(folder+'/pilot.md','# Pilotage des collections cadeaux\n\nRapport éditorial au '+pilot.generatedAt+'. Les objectifs sont des pistes de recherche, jamais des offres confirmées. Les budgets excluent les prix inconnus.\n\n'+pilot.live+' produits récents retenus ; '+pilot.reviewDueTotal+' fiches à revérifier.\n\n| Type | Collection | Produits | Objectif | À trouver | Suggestion à rechercher |\n|---|---|---:|---:|---:|---|\n'+pilot.rows.filter(r=>r.missing>0).map(r=>`| ${r.kind} | ${r.name} | ${r.count} | ${r.target} | ${r.missing} | ${r.suggestion} |`).join('\n')+'\n');
