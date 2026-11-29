import assert from 'node:assert/strict';
import fs from 'node:fs';
import { getGiftCatalog } from '../src/lib/gift-catalog';
import { fresh } from '../src/lib/gift-engine';
const catalog=getGiftCatalog();
const mapping={...JSON.parse(fs.readFileSync('functions/data/affiliate-mapping.json','utf8')),...JSON.parse(fs.readFileSync('functions/data/manual-affiliate-mapping.json','utf8'))};
const ids=new Set<string>();
for(const gift of catalog.gifts){assert(!ids.has(gift.id));ids.add(gift.id);assert(fresh(gift));assert(fs.existsSync('public'+gift.image),gift.image);assert(fs.existsSync('content/'+gift.id+'.mdx'));assert(mapping[gift.go.slice(4)],gift.go);assert(!gift.go.includes('https:'));assert(!gift.brand.match(/^(amazon|darty|cdiscount)$/i));if(gift.price!==null)assert(gift.price>0);}
console.log(JSON.stringify({gifts:catalog.gifts.length,priced:catalog.gifts.filter(g=>g.price!==null).length,brands:new Set(catalog.gifts.map(g=>g.brand)).size,lastObservation:catalog.latest,checkedImagesAndAliases:ids.size},null,2));
