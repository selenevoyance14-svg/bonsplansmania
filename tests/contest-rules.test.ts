import test from "node:test"
import assert from "node:assert/strict"
import type {ArticleMeta} from "../src/lib/articles"
import {contestFor} from "../src/lib/contests"
import {offerHasEnded} from "../src/lib/deal-archive"
const game=(description:string,slug="demo",endDate?:string)=>contestFor({slug,title:"Jeu concours",description,tags:[],endDate} as unknown as ArticleMeta,"")
test("Une mécanique inconnue ne donne ni tirage ni valeur individuelle",()=>{
 const x=game("10 000 € de dotation totale")
 assert.deepEqual(x.modes,[])
 assert.equal(x.cents,undefined)
 assert.equal(offerHasEnded(x.end),false)
})
test("Les formulations négatives ne créent pas de rappel ou d’achat obligatoire",()=>{
 const x=game("Aucun achat obligatoire. Ce jeu ne permet pas de rejouer chaque jour.")
 assert.deepEqual(x.modes,[0])
})
test("Le rejeu avec preuve d’achat reste distinct du calendrier gratuit",()=>{
 const x=game("","concours-ptit-louis-asterix-achat-obligatoire-2026-2027")
 assert.ok(x.replay && x.modes.includes(1) && x.modes.includes(8))
 const y=game("","concours-calendrier-avent-le-slip-francais-2026","2026-12-24")
 assert.ok(y.replay && !y.modes.includes(1))
 assert.equal(offerHasEnded(y.end,new Date("2026-12-24T22:58:59Z")),false)
 assert.equal(offerHasEnded(y.end,new Date("2026-12-24T23:00:00Z")),true)
})
