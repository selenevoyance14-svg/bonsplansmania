import fs from 'node:fs';
import assert from 'node:assert/strict';
import matter from 'gray-matter';
const slugs=[
 'test-produit-gratuit-carrefour-mon-avis-le-rend-gratuit',
 'test-gratuit-testezpournous-testeur-produits-2026',
 'bon-plan-envie-de-bien-manger-30-bons-reduction-lactalis-2026',
 'ipsos-isay-sondages-remuneres-avis-recompenses-2026',
 'widilo-cashback-codes-promo-5-euros-offerts-2026',
 'sampleo-test-produit-ambassadeur',
 'sampleo-cashback-courses-friskies-pampers-rozana-avril-2026',
 'sondages-remuneres-gratuits-gagner-argent-2026',
 'offres-de-remboursement-odr-applis-gratuites-2026',
 'kiabi-community-test-produit-vetements-gratuit',
 'la-boite-rose-coffrets-gratuits-grossesse-bebe',
 'top-sites-tester-produits-gratuits-2026',
 'bon-plan-12-applis-payer-moins-cher-courses-2026',
 'code-promo-blancheporte-mars-2026',
 'bon-plan-apple-airpods-4-ecouteurs-bluetooth-reduction-active-bruit-141-euros',
 'soldes-ete-2026-dates-astuces-vrais-bons-plans',
];
const mapping={...JSON.parse(fs.readFileSync('functions/data/affiliate-mapping.json','utf8')),...JSON.parse(fs.readFileSync('functions/data/manual-affiliate-mapping.json','utf8'))};
let articles=0,links=0;
for(const slug of slugs) {
 const {data,content}=matter(fs.readFileSync(`content/${slug}.mdx`,'utf8'));
 assert.ok(data.title && data.description && data.date && data.category,slug);
 assert.ok(fs.existsSync(`public${data.image}`),`Image absente ${slug}`);
 assert.doesNotMatch(data.image,/\.svg$/i);
 assert.doesNotMatch(content,/^# /m,`Deuxième H1 ${slug}`);
 for(const match of content.matchAll(/\/article\/([a-z0-9-]+)/g)) {assert.ok(fs.existsSync(`content/${match[1]}.mdx`),`Article lié absent : ${match[1]}`);links++;}
 for(const match of content.matchAll(/\/go\/([a-z0-9-]+)/g)) {assert.ok(mapping[match[1]],`Alias absent ${match[1]}`);links++;}
 articles++;
}
console.log(JSON.stringify({articles,internalLinksChecked:links,images:'OK',frontmatter:'OK'}));
