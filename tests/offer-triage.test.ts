import { test } from "node:test";
import assert from "node:assert/strict";
import {DAY,bucket,canValidate,currentEntry,due,exportText,isOutsideAmazon,noticeAfter,scanLabel,supportsScan,type TriageOffer,type RecordEntry} from "../src/lib/offer-triage";
const threshold=noticeAfter("bon-plan","2026-11-22")!;
const item:TriageOffer={slug:"bpm-test",title:"Un exemple",merchant:"Carrefour",price:"29,99 €",category:"bon-plan",updated:"2026-11-22",threshold,version:"1",multi:false,canScan:true};
const entry:RecordEntry={version:"1",note:"",action:"same",time:threshold};
test("La date de référence, le seuil strict et les trois jours avant le rappel",()=>{
 assert.equal(threshold,Date.parse("2026-11-22T12:00:00")+21*DAY);
 assert.equal(bucket(item,threshold),"soon");assert.equal(bucket(item,threshold+1),"old");
 assert.equal(bucket(item,threshold-3*DAY),"soon");assert.equal(bucket(item,threshold-3*DAY-1),"recent");
 assert.equal(noticeAfter("test-gratuit","2026-09-11"),undefined);
 assert.equal(noticeAfter("concours","2026-09-11"),undefined);
 for(const cat of ["code-promo","box-beaute","calendrier-avent"])assert.equal(noticeAfter(cat,item.updated),threshold);
 assert.equal(noticeAfter("bon-plan","abc"),undefined);
});
test("Exclure les offres Amazon et garder les produits de marque Amazon vendus ailleurs",()=>{
 assert.equal(isOutsideAmazon({...item,amazonAsin:"ABCDEFGHIJ"}),false);
 assert.equal(isOutsideAmazon({...item,merchant:"Amazon Marketplace"}),false);
 assert.equal(isOutsideAmazon({...item,affiliateUrl:"https://amzn.to/q"}),false);
 assert.equal(isOutsideAmazon({...item,merchant:undefined,title:"Sélection Amazon"}),false);
 assert.equal(isOutsideAmazon({...item,title:"Amazon Echo chez Carrefour"}),true);
 assert.equal(isOutsideAmazon({...item,merchant:undefined,affiliateLinks:[{url:"https://www.amazon.fr/dp/AAA"}]}),false);
});
test("Lecture sans validation des codes et prix conditionnels",()=>{
 assert.equal(supportsScan("Robot","bon-plan","15 €",true,true),true);
 assert.equal(supportsScan("Robot","bon-plan","15 €",false,true),false);
 assert.equal(supportsScan("Robot","bon-plan","15 €",true,false),false);
 for(const title of ["15 € sur la carte","10 € remboursés","5 € en cagnotte","prix après code"])
   assert.equal(supportsScan(title,"bon-plan","15 €",true,true),false);
 assert.equal(supportsScan("Coffret","code-promo","15 €",true,true),false);
 assert.equal(supportsScan("Robot","bon-plan","Dès 10 €",true,true),false);
 const scan={version:"1",stock:"in" as const,checkedAt:"2026-12-12",message:""};
 assert.match(scanLabel(item,{...scan,priceCents:2999}),/à confirmer/);
 assert.match(scanLabel(item,{...scan,priceCents:2799}),/Écart possible/);
 assert.match(scanLabel(item,{...scan,stock:"out"}),/à confirmer/);
});
test("Rappels privés et invalidation après une modification",()=>{
 assert.equal(due(item,entry,threshold+6*DAY),false);assert.equal(due(item,entry,threshold+7*DAY),true);
 assert.equal(due(item,{...entry,action:"later"},threshold+DAY),true);
 assert.equal(currentEntry({...item,version:"2"},entry,threshold+1),undefined);
 assert.equal(currentEntry(item,{...entry,cents:-1},threshold+1),undefined);
 assert.equal(canValidate({...item,endDate:"2026-12-12"},threshold),false);
 assert.equal(due({...item,endDate:"2026-12-12"},entry,threshold),true);
 assert.equal(canValidate({...item,endDate:"2026-12-13"},threshold),true);
});
test("Bilan manuel sans publication ni rappel différé",()=>{
 assert.equal(exportText([{item,entry:{...entry,action:"later"}}]),"");
 const txt=exportText([{item,entry:{...entry,action:"changed",cents:2199}}]);
 assert.match(txt,/21,99 €/); assert.match(txt,/article\/bpm-test/);assert.match(txt,/Aucun push/);
});

test("Une fiche déjà archivée ailleurs ne revient pas en alerte et ne part pas dans la consigne Codex",()=>{
 const record:RecordEntry={...entry,action:"archived",note:"Déjà fait"};
 assert(!due(item,record,threshold+30*DAY));
 assert.equal(currentEntry(item,record,threshold+30*DAY),record);
 assert.equal(exportText([{item,entry:record}]),"");
 assert.equal(currentEntry({...item,version:"2"},record,threshold+30*DAY),undefined);
 assert(due(item,undefined,threshold+DAY));
});
