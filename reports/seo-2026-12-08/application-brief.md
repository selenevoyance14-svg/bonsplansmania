# Application du brief SEO Bons Plans Mania — 8 décembre 2026

## Périmètre et état

Travail préparé dans `/Users/Yann/Documents/oracle/bpm-pending-concours`. Aucun push, déploiement, envoi de message ni modification des comptes Cloudflare, Search Console, Amazon ou Bing.

Le dépôt était déjà fortement modifié et divergent du suivi local `origin/main` (111 commits d’avance, 312 de retard à l’inspection initiale). Les changements existants ne font pas partie de cette livraison. Les fichiers générés étaient eux aussi déjà modifiés ; ils ont été régénérés par le prébuild habituel. Avant un push demandé ultérieurement, isoler les fichiers de ce lot et intégrer le dernier `origin/main`.

Les trois TSV ont été retrouvés dans les fichiers du Gist via son API, récupérés et analysés : 1 000 mots-clés positionnés, 109 quick wins et 63 opportunités. Les originaux sont disponibles dans `donnees-source/`. Ma première lecture avait récupéré uniquement le Markdown, ce qui expliquait à tort leur absence supposée. Les chiffres proviennent du relevé fourni, pas d’une nouvelle mesure indépendante. Aucun accès Search Console, rapports Amazon Partenaires ou statistiques Bing n’a été trouvé parmi les outils connectés disponibles. Un clic absent d’un fichier incomplet n’est jamais assimilé à zéro.

## P0 — Soldes d’hiver

- Nouvelle page pérenne `/soldes-hiver`, titre et H1 sur les soldes d’hiver 2027.
- Calendrier national, exceptions, achats en ligne, méthode de comparaison, droits et FAQ.
- Mise en avant sur l’accueil, lien dans le menu, ajout au sitemap et lien depuis l’article des soldes d’été 2026.
- Distinction entre promotions de décembre et soldes de janvier : aucune remise de janvier ni futur stock inventés.
- Liens vers les hubs Amazon, maison, mode, beauté et tech, sans créer de nouvelle destination affiliée.
- Correction du brief : Bas-Rhin et Haut-Rhin ne sont pas dans les quatre départements lorrains à calendrier avancé.

Sources consultées :
- [Source officielle](https://www.lyon-metropole.cci.fr/actualite/dates-des-soldes-2027)
- [Source officielle](https://www.france.fr/fr/evenement/soldes-hiver/)
- [Source officielle](https://www.service-public.gouv.fr/particuliers/vosdroits/F24037)
- [Source officielle](https://www.economie.gouv.fr/dgccrf/les-fiches-pratiques/soldes-droit-des-consommateurs-et-obligations-des-commercants)

Après publication : inspection d’URL Search Console avant le 24 décembre. Le code et le sitemap ne garantissent pas l’indexation.

## P0 / P1 — Pages gagnantes et maillage

Seize articles touchés au total ; URL et date de publication conservées, aucune remontée ajoutée.

Huit fiches enrichies avec réponse rapide, conditions, aide sur le compte/candidature, questions et liens proches :
- Mon Avis Le Rend Gratuit Carrefour ;
- Testez Pour Nous ;
- Envie de Bien Manger ;
- Ipsos iSay ;
- Widilo ;
- Sampleo ;
- Kiabi Community ;
- La Boîte Rose.

Deux guides apportent des liens entrants supplémentaires : comparatif des sites de tests et comparatif des applications courses. Les pages les plus proches se renvoient aussi des liens. Le hub des tests gratuits comporte cinq entrées éditoriales vers les principaux programmes. La page marque Envie de Plus explique désormais la différence entre coupon, échantillon, remboursement après achat et garantie satisfait ou remboursé.

Fiches complémentaires :
- Blancheporte : information actuelle sourcée, mode d’emploi, exclusions et conservation de l’ancienne opération dans une archive clairement annoncée ; aucune remise de septembre présentée comme encore active.
- AirPods 4 ANC : clarification de la version, correction du boîtier USB-C / charge sans fil, suppression de l’ancien prix non revérifié et des anciennes promesses de livraison ou retour ; caractéristiques vérifiées chez Apple. Prix Amazon non relevé.
- Soldes d’été : lien vers les soldes d’hiver, sans changement artificiel de fraîcheur pour ce seul lien.

Les titres pérennes enrichis ne sont pas artificiellement datés « 2027 » dès le 8 décembre. Une nouvelle vérification des conditions sera nécessaire lors du passage effectif à 2027. Aucun vécu, colis reçu ni capture d’inscription de Nathalie n’a été inventé : ces éléments doivent venir d’elle.

Sources principales des programmes : pages et FAQ officielles Carrefour, Testez Pour Nous, Envie de Bien Manger, Ipsos iSay, Widilo, Sampleo, Kiabi Community et La Boîte Rose. Les liens des sources sont conservés dans les ajouts éditoriaux.

## P1 — Indexation et offres expirées

Inventaire : `inventaire-offres-2026-12-08.tsv`, 4 696 offres des catégories commerciales dont 1 420 à expiration explicitement confirmée par `expired` ou `endDate` dépassée. Ce nombre ne prétend pas identifier toutes les offres réellement indisponibles chez les marchands.

- Aucun nouveau nettoyage massif de l’index n’a été appliqué sans données de clics.
- La politique de désindexation préexistante reste en place ; le lot n’a pas réindexé en masse les archives.
- Ajout du champ `keepIndexedWhenExpired: true` pour garder une URL expirée qui reçoit des clics, après revue. Un `noindex: true` explicite reste prioritaire.
- Les nouvelles fiches Amazon ponctuelles datées après le 8 décembre 2026 sont exclues par défaut du sitemap ; guides, comparatifs et contenus permanents restent éligibles. Leur URL reste accessible depuis les hubs. Ceci n’ajoute pas automatiquement un noindex.

Outil de rapprochement, en lecture seule :

```sh
node scripts/audit-expired-seo.mjs --date 2026-12-08
node scripts/audit-expired-seo.mjs --date 2026-12-08 --gsc-90 /chemin/pages-90j.tsv --gsc-16 /chemin/pages-16mois.tsv
```

Les exports doivent porter sur les pages, avec URL, clics et impressions. Le fichier 90 jours et le fichier 16 mois sont distincts. `--complete-90` autorise à interpréter une URL absente comme zéro uniquement si l’export 90 jours est réellement exhaustif, sans filtres ni troncature. Le script ne modifie aucun article ni aucune redirection, même avec cet argument.

Décisions après import : expirée + clics => conserver indexée, bandeau terminé, alternatives pertinentes ; expirée + zéro confirmé => proposer noindex/follow et sortie sitemap pour revue ; disponibilité non vérifiée => recherche marchand. Ne pas rediriger en masse vers une catégorie sans correspondance réelle.

## P1 — Amazon et intention d’achat

- Nouveau guide pérenne `/amazon-outlet` : différences Outlet, Seconde main / Warehouse et Renewed ; tableau, critères et limites. Pas de prix ni de prétendue expérience personnelle.
- Liens depuis le menu et la page des codes Amazon ; ajout au sitemap.
- `/code-promo/amazon` enrichie : coupon à cocher, code, exclusions, Prime, panier final et absence de code universel garanti.
- Le bouton générique Amazon ne renvoie plus à une fiche produit particulière sans rapport ; il mène à la sélection Amazon interne.
- Recommandations filtrées par famille de produits, avec exclusion des simples tags génériques et de la marque seule. Régression sèche-cheveux / babyphone Philips couverte par un test.
- Suppression du bloc commercial premium en tête des programmes gratuits et des recommandations commerciales automatiques sur concours, tests gratuits et programmes explicitement identifiés. La newsletter existante est conservée.

Sources du guide Outlet : documentation Amazon Outlet, About Amazon sur les retours et documentation officielle Amazon Renewed. Les résultats consultés montrent aussi une forte présence de guides spécialisés sur les aspirateurs robots ; ce relevé n’est pas un export SERP France reproductible DataForSEO. Les guides existants air fryer et robots sont reliés au nouveau guide plutôt que dupliqués en urgence avec des classements non testés.

## P2 — Calendrier à exécuter au bon moment

| Travail | Échéance éditoriale | État |
|---|---|---|
| Soldes d’hiver | Décembre 2026 | Page et maillage prêts ; publication et inspection GSC à faire |
| Vérification des pages gagnantes pour 2027 | Fin décembre / début janvier | Enrichissement durable fait ; nouvelle vérification des conditions à la bascule |
| Saint-Valentin | Début janvier | À préparer avec inventaire réel et choix de cadeaux |
| French Days printemps | Début mars | Dates à confirmer auprès des organisateurs |
| Fête des mères | Mi-mars | Préparer une page pérenne utile |
| Soldes d’été | Mi-avril | Conserver les URL déjà positionnées ; organiser le hub pérenne |
| Prime Day | Fin mai | Ne pas inventer les dates ni les promotions |
| French Days rentrée | Fin juillet | Dates à confirmer |
| Calendriers de l’Avent | Fin août | Utiliser les produits et visuels effectivement annoncés |
| Black Friday | Début septembre | Guide pérenne et sélections vérifiées |

`/fete-des-peres` est effectivement en noindex dans le code ; le commentaire indique une mise hors saison de l’édition 2026. La réactiver avant avril après enrichissement pour le 20 juin 2027. La simple levée du noindex sur son contenu actuel daté 2026 ne serait pas une actualisation suffisante.

Le hub des tests gratuits est renforcé. Nouveau hub pérenne `/echantillons-gratuits`, avec distinctions entre échantillons, coffrets et tests sur candidature, programmes vérifiés, conditions et FAQ. Les guides existants des sondages rémunérés et des offres de remboursement sont enrichis et reliés aux programmes proches. Les hubs concours et box beauté restent à approfondir avec les clics GSC et une vraie expérience de la propriétaire. Aucune page n’a été appelée « testée par Nathalie » sans retour réel.

## P3 — Technique

- `Product` / `Offer` ne sont plus émis pour les programmes gratuits sur la base d’un montant figurant dans `price` (par exemple une condition d’achat).
- Le balisage produit exige une catégorie compatible et un produit identifiable : ASIN ou `schemaProduct: true` relu explicitement. Les programmes peuvent déclarer `schemaProduct: false`. Les comparatifs multi-produits ne sont pas déclarés comme un produit unique.
- `Article` et `BreadcrumbList` sont conservés.
- La date structurée des articles était déjà `updated || date`, sans substitution de la date du jour ; aucun mécanisme automatique n’a été désactivé inutilement. La date de relevé des offres Amazon est distincte de la date éditoriale.
- Initialisation des emplacements AdSense via IntersectionObserver à proximité du viewport ; réservation de hauteur et démarrage du délai de détection d’annonce vide après demande. Le script AdSense et le consentement ne sont pas contournés. Aucun gain Lighthouse chiffré n’est revendiqué sans mesure.
- Ajout de `Cache-Control: no-transform` à la règle HTML de `_headers`, méthode documentée par Cloudflare pour empêcher notamment Email Obfuscation de réécrire les liens mailto. À vérifier sur la réponse publique après déploiement : aucune modification du compte Cloudflare n’a été faite.

Référence : [documentation Cloudflare Email Address Obfuscation](https://developers.cloudflare.com/waf/tools/scrape-shield/email-address-obfuscation/).

## Liens entrants et suivi externe

Aucun lien acheté, désaveu massif ni sollicitation envoyée. Des propositions de partenariat peuvent être préparées à partir de pages utiles ; l’envoi à des tiers exige une demande explicite.

Après publication :
1. Inspecter `/soldes-hiver`, puis suivre chaque semaine clics et impressions des pages P1 sur 3 mois.
2. Exporter les pages GSC sur 90 jours et 16 mois, sans confondre ETV DataForSEO et clics réels.
3. Contrôler chaque mois les pages indexées, revenus Amazon par sous-tag / alias et revenus AdSense.
4. Examiner les statistiques d’exploration GSC, Bing et les événements Cloudflare pour les 403/429 ; ne pas ouvrir largement le WAF sur la base d’une supposition.
5. Nouveau relevé DataForSEO début février 2027.

Ces opérations futures et l’inspection d’URL ne sont pas déclarées effectuées. Aucune automatisation récurrente n’a été créée.

## Vérification

- Tests ciblés : balisage programmes, familles de recommandations, règle sitemap, conservation des archives à trafic et filtrage des campagnes : OK.
- Validation contenu : 16 articles, 147 liens internes ou alias, images et frontmatters : OK.
- TypeScript : OK lors du contrôle ciblé.
- ESLint ciblé : zéro erreur ; avertissement image existant dans le filtre des tests.
- `git diff --check` : OK.
- Prébuild : sorties articles, RSS, catalogue et mapping régénérées. Quatre avertissements préexistants concernent des prix dans les textes alternatifs des articles Gillette Body i5, Remington multifonction, Fila Disruptor et Clatronic voyage ; aucun ne fait partie des seize articles modifiés.
- Build standard : échec Turbopack dû au lien symbolique `node_modules` préexistant hors de sa racine.
- Build Webpack final : export complet des 7 806 pages réussi, après correction du lien Blancheporte et intégration du complément issu des TSV. Le nettoyage final RSC du projet a aussi été exécuté.


### Contrôle visuel et navigation

- Soldes d’hiver contrôlés à 1 440 px et 390 px : pas de débordement horizontal du document ; les tableaux défilent dans leur conteneur sur mobile.
- Amazon Outlet et Échantillons gratuits contrôlés à 390 px : pas de débordement horizontal.
- Captures : `soldes-desktop.png`, `soldes-mobile.png` et `echantillons-mobile.png`.
- Canonicals, H1 uniques, indexabilité, sitemap et liens de l’accueil contrôlés dans le HTML généré.
- Balisage Carrefour / Ipsos : Article et BreadcrumbList présents, Product absent.
- La console locale signale des requêtes de préchargement RSC `.txt` en 404 : le nettoyage de ces fichiers est une politique préexistante du dépôt pour la limite de fichiers Cloudflare, pas une erreur introduite par les nouveaux composants. Les pages HTML s’affichent. Le serveur statique local ne fournit pas non plus les Functions `/api/amazon/*`, donc il ne permet pas de valider les prix API. Une vérification de l’accueil effectuée pendant la reconstruction utilisait momentanément un ancien nom de CSS ; le contrôle final doit employer les assets du même export. Aucune mesure Lighthouse en production n’a été effectuée.

### Fichiers du lot à isoler lors de la publication

- Les seize MDX listés dans `scripts/validate-seo-brief-content.mjs`.
- `src/lib/seo-editorial.ts`, `src/lib/active-product-tests.ts`, modifications ciblées de `src/lib/articles.ts`.
- `src/app/soldes-hiver/`, `src/app/amazon-outlet/`.
- `src/app/article/[slug]/page.tsx`, `src/app/code-promo/[marque]/page.tsx`, `src/app/marque/[slug]/page.tsx`.
- `src/app/sitemap.ts`, `src/app/components/AdBlock.tsx`, `src/app/components/Header.tsx`.
- `src/app/refonte-preview/RefontePreviewContent.tsx`, les deux fichiers de `src/app/tests-produits-gratuits-2026/`.
- `public/_headers`, les trois scripts `audit-expired-seo.mjs`, `test-seo-editorial.ts`, `validate-seo-brief-content.mjs` et ce dossier de rapport.
- Sorties du prébuild : `public/articles.json`, `public/rss.xml`, `public/monitoring-catalog.json`, `functions/data/affiliate-mapping.json` ; elles étaient déjà modifiées avant ce lot et mélangent donc l’état local existant. Les régénérer depuis le checkout propre de publication au lieu de reprendre tout leur diff aveuglément.
- L’article Carrefour était déjà modifié avant le travail : conserver les apports antérieurs en isolant le lot. `src/app/code-promo/page.tsx`, `src/lib/code-promo-offers.ts` et `functions/data/manual-affiliate-mapping.json` contenaient aussi des modifications existantes et n’ont pas été édités pour ce lot.


## Analyse des TSV retrouvés

- Le fichier des 1 000 mots-clés couvre 225 URL distinctes dans cet échantillon. Ce chiffre ne contredit pas les 504 URL du diagnostic global : les périmètres diffèrent.
- Les 109 quick wins couvrent 51 pages. `quick-wins-par-page.tsv` regroupe toutes les variantes par URL sans additionner leurs volumes comme un marché unique.
- Carrefour, Testez Pour Nous et Envie de Bien Manger concentrent 85.4 % de l’ETV des quick wins fournis. L’ETV reste une estimation et ne prouve ni visites ni revenus.
- Sampleo : le fichier pointe vers `/article/sampleo-cashback-courses-friskies-pampers-rozana-avril-2026`. Cette URL est désormais enrichie aussi, sans redirection ; le guide général est conservé et les deux sont reliés. Les anciennes campagnes sont présentées comme un historique daté, jamais comme actuellement ouvertes.
- Les opportunités confirment notamment Amazon Outlet (18 100), échantillon gratuit (18 100), sondage rémunéré (5 400), ODR (4 400) et soldes hiver 2027 (6 600). Ce sont les volumes du fichier fourni, pas des promesses de trafic.
- Les variantes « mon compte », « bon de réduction », les différences de programmes et les questions de candidature sont traitées dans les ajouts. Les pages qui n’ont pas été revérifiées ne sont pas présentées comme déjà optimisées.

Complément de fichiers du lot : `src/app/echantillons-gratuits/page.tsx`, les trois MDX Sampleo positionné / sondages / ODR référencés dans le script de validation et les TSV/synthèses du dossier de rapport.


### Résultat final

Les trois nouvelles routes sont présentes dans le sitemap exporté ; le lien Blancheporte corrigé et la page Sampleo positionnée ont été contrôlés dans l’export final. Les seize images MDX sont de vrais fichiers raster, vérifiés par leur signature. Le lot est préparé et vérifié en local, sans publication. Les exports GSC et les retours personnels de Nathalie restent nécessaires pour les décisions et témoignages qui en dépendent.


## Intégration de publication

Lot isolé sur le dernier `origin/main`, en conservant les mises à jour déjà publiées. Les catégories `guide`, nouveaux liens d’affiliation, nouveaux contrôles des boutons et nouveaux composants de recommandations sont conservés. Les ajouts SEO sont fusionnés avec les vérifications plus récentes plutôt que de réintroduire d’anciennes offres ou archives.

La fiche Blancheporte conserve son code et ses conditions vérifiées du 8 décembre ; seuls le balisage et les liens utiles sont ajoutés. Sampleo conserve la distinction et les campagnes revues en novembre, avec ajout de l’encadré, des questions de compte et du maillage. La Boîte Rose conserve les modalités et vérifications du 7 décembre, avec une FAQ neutre sur retrait/envoi plutôt que l’ancienne présentation API contradictoire.

Le contrôle de pertinence produit est aussi appliqué aux remplacements dynamiques des recommandations, fonctionnalité ajoutée sur `main` depuis la préparation du lot.

Périmètre des données générées lors de l’intégration : une fiche modifiée dans le catalogue de suivi (AirPods) et quatorze fiches de ce lot dans les recommandations. Les rapports cadeaux, le cache TypeScript et la seule date du flux RSS sont exclus de la publication. Le dossier de travail partagé reste inchangé pendant cette publication.

Validation de la version fusionnée avant envoi : export Webpack de 8 696 pages réussi ; 16 articles et 155 liens validés ; nouvelles routes, sitemap, canonicals, absence de Product sur les programmes et conservation du code Blancheporte vérifiés dans le HTML final. Tests des recommandations statiques et dynamiques réussis ; TypeScript et lint sans erreur (un avertissement image existant). Base distante recontrôlée avant publication : aucun écart.
