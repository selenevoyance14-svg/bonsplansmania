import { test } from "node:test";
import assert from "node:assert/strict";
import { codexBrief, codexLink, endBlock, reasonsFor, validEndAction, type EndAction } from "../src/lib/offer-closure";
const now=new Date("2026-12-14T08:30:00+01:00");
const item={slug:"demo",title:"Crème jour & nuit 50 ml",category:"bon-plan",hasLink:true,endVersion:"abcd"};
const proof:EndAction={version:"abcd",confirmedSource:true,verifiedAt:now.toISOString(),reason:"removed",source:"destination"};

test("Motifs adaptés aux produits, concours, tests et codes",()=>{
  assert(reasonsFor("concours").includes("contest"));
  assert(!reasonsFor("concours").includes("removed"));
  assert(reasonsFor("test-gratuit").includes("test"));
  assert(reasonsFor("code-promo").includes("code"));
  for (const [category,reason] of [["concours","contest"],["test-gratuit","test"],["code-promo","code"],["bon-plan","removed"],["calendrier-avent","ended"]])
    assert(validEndAction({...item,category},{...proof,reason},now));
});

test("Rupture, erreur, conflit de date, fiche modifiée ou observation périmée ne justifient jamais une fin",()=>{
  for (const reason of ["link","stock","uncertain","contest","test","code","other","__proto__"])
    assert(!validEndAction(item,{...proof,reason},now));
  for (const changes of [{endDate:"2026-12-14"},{endDate:"2026-12-16"},{endDate:"x"},{hasLink:false},{expired:true},{offerEndConfirmed:true},{offerEndSource:"https://site.test"},{endVersion:"new"}])
    assert(!validEndAction({...item,...changes},proof,now));
  for (const changes of [{verifiedAt:"2036-12-14T00:00:00Z"},{verifiedAt:"2026-12-12T00:00:00Z"},{verifiedAt:"x"},{confirmedSource:false},{source:"document"}])
    assert(!validEndAction(item,{...proof,...changes},now));
  assert(endBlock(item,now,true));
  const documented={...item,offerEndConfirmed:true,offerEndReason:"Fin indiquée",offerEndSource:"https://example.org",endDate:"2026-12-13"};
  assert(!validEndAction(documented,proof,now));
  assert(validEndAction(documented,{...proof,source:"document"},now));
});

test("La consigne Codex est relue, encodée et attachée au bon dépôt, sans lien de suivi ni publication",()=>{
  const text=codexBrief({...item,price:"17,95 €"},"Vérifie #7 & 8 + 5 % ?\nPrix avant / après.");
  const url=new URL(codexLink(text));
  assert.equal(url.protocol,"codex:");
  assert.equal(url.host,"new");
  assert.deepEqual([...url.searchParams.keys()],["originUrl","prompt"]);
  assert.equal(url.searchParams.get("originUrl"),"https://github.com/selenevoyance14-svg/bonsplansmania.git");
  assert.equal(url.searchParams.get("prompt"),text);
  assert.match(text,/https:\/\/bonsplansmania.fr\/article\/demo/);
  assert.match(text,/17,95 €/);
  assert.match(text,/Ne publie rien/);
  assert(!text.includes("/go/"));
});
