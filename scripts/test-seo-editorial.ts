import { resolveRelatedArticles, type RelatedArticle } from "../src/lib/related-articles";
import assert from "node:assert/strict";
import { canDescribeProduct, sharesProductTopic, isNewTransientAmazonDeal } from "../src/lib/seo-editorial";
import { getArticleBySlug, getAffiliateRecommendations, shouldNoIndexArchivedArticle } from "../src/lib/articles";
import { getActiveProductTests } from "../src/lib/active-product-tests";

assert.equal(canDescribeProduct({category:"test-gratuit",schemaProduct:true}),false);
assert.equal(canDescribeProduct({category:"bon-plan"}),false); // 30 € d'achats pour un programme ≠ prix produit
assert.equal(canDescribeProduct({category:"bon-plan",amazonAsin:"B012345678"}),true);
assert.equal(canDescribeProduct({category:"comparatif",amazonAsin:"B012345678"}),false);
assert.equal(canDescribeProduct({category:"bon-plan",amazonAsin:"B012345678",schemaProduct:false}),false);
assert.equal(sharesProductTopic({title:"Sèche-cheveux Philips",tags:["amazon","Philips"]},{title:"Babyphone Philips Avent",tags:["amazon","Philips"]}),false);
assert.equal(sharesProductTopic({title:"Sèche-cheveux Philips",tags:["amazon"]},{title:"Sèche-cheveux Remington",tags:["amazon"]}),true);
assert.equal(sharesProductTopic({title:"Guide général",tags:["amazon","2026","bon-plan"]},{title:"Babyphone",tags:["amazon","2026","bon-plan"]}),false);
const deal={category:"bon-plan",date:"2026-12-09",affiliateUrl:"https://amzn.to/example"};
assert.equal(isNewTransientAmazonDeal(deal),true);
assert.equal(isNewTransientAmazonDeal({...deal,date:"2026-12-08"}),false);
assert.equal(isNewTransientAmazonDeal({...deal,evergreen:true}),false);
assert.equal(isNewTransientAmazonDeal({...deal,category:"comparatif"}),false);
const carrefour=getArticleBySlug("test-produit-gratuit-carrefour-mon-avis-le-rend-gratuit");
assert.ok(carrefour);
assert.equal(canDescribeProduct(carrefour.meta),false);
assert.deepEqual(getAffiliateRecommendations(carrefour.meta.slug,carrefour.meta.category,carrefour.meta.tags),[]);
const ipsos=getArticleBySlug("ipsos-isay-sondages-remuneres-avis-recompenses-2026");
assert.ok(ipsos);
assert.deepEqual(getAffiliateRecommendations(ipsos.meta.slug,ipsos.meta.category,ipsos.meta.tags),[]);
assert.equal(shouldNoIndexArchivedArticle({...carrefour.meta,evergreen:false,expired:true,keepIndexedWhenExpired:true}),false);
assert.equal(shouldNoIndexArchivedArticle({...carrefour.meta,expired:true,keepIndexedWhenExpired:true,noindex:true}),true);
const dryer=getArticleBySlug("comparatif-meilleurs-seche-cheveux-amazon-2026-guide-achat");
assert.ok(dryer);
for(const item of getAffiliateRecommendations(dryer.meta.slug,dryer.meta.category,dryer.meta.tags,10)) {
  assert.doesNotMatch(item.meta.title.toLowerCase(),/babyphone|avent|aspirateur|airpods/);
}
for(const entry of getActiveProductTests()) {
  const article=getArticleBySlug(entry.articleHref.replace('/article/',''));
  assert.ok(article);
  if(entry.status==='Campagne') assert.ok(article.meta.endDate);
}
console.log("SEO : balisage programmes, recommandations, sitemap et campagnes vérifiés.");

const relatedFixture = (slug: string, title: string): RelatedArticle => ({
  slug, title, category: "bon-plan", tags: ["Philips"], brands: ["philips"], themes: ["cheveux"],
  image: "/test.png", imageAlt: title, date: "2026-12-08", published: true,
});
const sourceDryer = relatedFixture("guide-seche-cheveux", "Guide sèche-cheveux");
const wrongBabyphone = relatedFixture("philips-avent", "Babyphone Philips Avent");
const matchingDryer = relatedFixture("philips-thermoshield", "Sèche-cheveux Philips Thermoshield");
assert.deepEqual(resolveRelatedArticles({version: 1, articles: [sourceDryer, wrongBabyphone, matchingDryer]}, sourceDryer.slug, [wrongBabyphone.slug]).map(a => a.slug), [matchingDryer.slug]);
console.log("Recommandations dynamiques : remplacement hors famille exclu.");
