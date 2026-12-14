import test from "node:test";
import assert from "node:assert/strict";
import {cardOffer, liveCardAsin} from "../src/lib/card-offer";

const item = {slug:"produit", category:"bon-plan", title:"Robot de cuisine", price:"60 €", prix_origine:"100 €"};
test("prix dans le titre et comparaison au pied de la carte", () => {
  const result = cardOffer(item);
  assert.equal(result.title,"Robot de cuisine à 60 € au lieu de 100 €");
  assert.equal(result.was,"100 €");
  assert.equal(result.savings,"−40%");
  assert.equal(cardOffer({...item,title:result.title}).title,result.title);
  assert.equal(cardOffer({...item,prix_origine:"55 €"}).was,undefined);
});
test("la référence Amazon reste liée au tarif chargé", () => {
  const a = {...item, title:"Robot à 60 € au lieu de 100 €", amazonAsin:"B0DW4DVZKZ"};
  assert.equal(liveCardAsin(a),a.amazonAsin);
  assert.equal(cardOffer(a,{price:"50 €",oldPrice:"75 €"}).title,"Robot à 50 € au lieu de 75 €");
  assert.equal(cardOffer(a,{price:"50 €"}).was,undefined);
  assert.equal(cardOffer(a,{inStock:false}).now,undefined);
  assert.equal(liveCardAsin({...a,multipleOffers:true}),undefined);
  assert.equal(liveCardAsin({...a,title:"Robot avec coupon"}),undefined);
});
test("pas de prix inventé, périmé ou appliqué à un guide", () => {
  assert.equal(cardOffer({...item,expired:true}).now,undefined);
  assert.equal(cardOffer({...item,price:undefined}).title,item.title);
  assert.equal(cardOffer({...item,category:"guide"}).title,item.title);
  assert.equal(cardOffer({...item,title:"10 € en bon d’achat"}).was,undefined);
});
