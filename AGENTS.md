# BonsPlansMania — consignes de livraison

## Push et mise en production

- Pour ce projet, toute demande utilisateur contenant « push », « pousse », « push tout » ou « mise en ligne » signifie : intégrer les modifications au dernier `main`, effectuer les vérifications adaptées, puis pousser directement sur `origin/main` afin de déclencher la mise en production.
- Ne jamais terminer une demande « push » en poussant uniquement une branche de travail, une branche `agent/*`, `codex/*` ou une branche de preview.
- Ne créer ou pousser une branche de preview que si l’utilisateur le demande explicitement.
- Une branche ou une copie de travail temporaire locale reste autorisée pour protéger les changements en cours. Avant la fin de la tâche, réappliquer proprement les commits sur le dernier `origin/main`, résoudre les conflits sans écraser les nouveautés, vérifier, puis pousser `main`.
- Préserver les modifications locales non liées et ne jamais les inclure automatiquement dans le commit de production.
- Après chaque publication, vérifier avec `git ls-remote --heads origin main` que `origin/main` pointe bien sur le commit attendu.
- Dans le compte rendu final, indiquer clairement le commit envoyé sur `main`. Si le déploiement automatique n’a pas pu être confirmé, le préciser sans présenter une simple branche distante comme étant en production.

## Contenus et visuels

- Ne jamais utiliser une image SVG comme visuel d’article. Utiliser une vraie image raster pertinente au format JPG, PNG ou WebP.
- Quand l’utilisateur demande un prix Amazon, vérifier et reprendre le prix Amazon actuellement affiché pour la variante concernée.
- Respecter strictement « remonte » et « ne remonte pas » : ne modifier la date de publication ou l’ordre d’affichage que si l’utilisateur le demande.
- Ne pas générer de preview éditoriale avant publication lorsque l’utilisateur demande un push direct.

## Liens affiliés et redirections

- Le lien affilié réel doit rester dans le frontmatter `affiliateUrl` afin d’alimenter le mapping serveur, mais il ne doit jamais être recopié tel quel dans le corps public d’un article.
- Dans le contenu Markdown, tous les boutons et liens commerciaux doivent utiliser `/go/<affiliateAlias-ou-slug>`.
- Les composants, tableaux, comparatifs et recommandations doivent également exposer une URL `/go/...`, jamais une URL de tracking brute.
- Les redirections commerciales passent par la Cloudflare Function `/go/[slug]`, répondent en 302 et les liens rendus conservent `rel="nofollow sponsored noopener"`.
- Lorsqu’un article contient plusieurs destinations commerciales différentes, créer un alias dédié pour chaque destination dans le mapping manuel au lieu d’insérer les URL affiliées dans le HTML.
- Le rendu des articles remplace automatiquement toute occurrence du `affiliateUrl` principal encore présente dans le Markdown par sa redirection `/go/...` ; cette sécurité ne dispense pas d'écrire directement l'alias propre dans les nouveaux contenus.

## Règles de rédaction des futurs articles

### Objectif éditorial

- Rédiger des articles utiles, chaleureux, naturels, faciles à lire et optimisés pour le référencement, sans promettre de résultat SEO ni exagérer les offres.
- Respecter les composants, les champs de frontmatter et les conventions déjà utilisés par le site.

### Titre principal H1

- Pour tous les prochains bons plans, privilégier **40 à 55 caractères** et viser un maximum de **60 caractères**, espaces et ponctuation compris. Au-delà de 60, justifier le dépassement dans le compte rendu éditorial, par exemple si une condition essentielle changerait le sens de l’offre.
- Rédiger un seul H1, naturel et lisible sur mobile. Pour une offre individuelle, commencer par le produit, intégrer la marque et le modèle dans l’ordre le plus fluide, puis ajouter « à » et le prix vérifié. Afficher le prix une seule fois. Préserver les prix Amazon dynamiques sans jamais les écrire en dur.
- Éviter les accroches génériques, les répétitions et les superlatifs. Réserver au sous-titre ou au tableau le marchand, la date, les caractéristiques secondaires et le détail des économies. Garder les précisions indispensables pour comprendre le prix, notamment un abonnement, une quantité imposée ou une remise différée.
- Pour une sélection ou un comparatif, nommer le thème commun sans attribuer le prix d’une référence à l’ensemble.
- Vérifier la longueur du titre réellement affiché dans le post et sur les cartes, prix dynamique inclus lorsqu’il est disponible. Relire sur mobile et ordinateur. Reformuler les titres trop longs sans les tronquer ni ajouter de mots pour atteindre 40 caractères.
- Exemples de rédaction fournis par Nathalie, avec des prix illustratifs à vérifier avant toute utilisation commerciale :
  - Trottinette Spider-Man de Stamp à 31,49 €
  - Air fryer Moulinex Easy Fry XXL à 84,99 €
  - Machine à café Ninja Luxe Café à 399,99 €
- Pour un guide permanent ou un test produit, privilégier un titre durable.
- Ne jamais actualiser une date uniquement pour donner une impression de fraîcheur : vérifier et actualiser réellement le contenu avant de modifier sa date.
- Si le titre de l'article génère déjà le H1, ne jamais ajouter un deuxième H1 dans le corps du contenu.


### Introduction

- Rédiger un court paragraphe de trois à quatre phrases, avec un ton humain, chaleureux et naturel.
- Présenter rapidement le produit, le marchand et le prix promotionnel.
- Ajouter le prix de référence et le pourcentage d'économie uniquement lorsque ces informations sont vérifiées.
- Préciser la nature du prix de référence : prix conseillé, ancien prix affiché ou autre référence connue.
- Mentionner une date de fin ou une disponibilité limitée uniquement si la source le confirme.
- Ne jamais inventer une vente flash, un stock presque épuisé, une urgence ou une durée limitée.

### Images

- Réutiliser le système d'images et les formats compatibles avec le projet ; ne pas convertir systématiquement les images existantes.
- Ajouter aux images informatives un texte alternatif précis décrivant uniquement ce qui est réellement visible, sans accumulation de mots-clés.
- Utiliser un attribut `alt` vide pour une image purement décorative.
- Ne jamais inventer une photo, une caractéristique visible ou un fichier absent.

### Prix promotionnel et prix de référence : règle obligatoire

- Pour toute création ou mise à jour d’une offre produit, rechercher et vérifier le prix promotionnel ET le prix de référence pour la même variante (format, taille, coloris, vendeur et état).
- Lorsque les deux prix sont vérifiés, afficher systématiquement le prix promotionnel, le prix de référence et sa nature, ainsi que l’économie en euros et en pourcentage dans le tableau de l’offre. Renseigner également les champs de prix prévus par le projet (`price`, `originalPrice`, `discount`) afin que les cartes affichent la comparaison.
- Distinguer un prix barré affiché par le marchand d’un ancien prix de vente vérifié ou d’un prix conseillé. Ne pas présenter ces références comme équivalentes.
- Si aucun prix de référence fiable n’est disponible, le signaler explicitement dans le tableau (« Prix de référence non communiqué » ou « Prix de référence non vérifié »), sans inventer de prix ni calculer de remise.
- Respecter les demandes de chapô sans prix : conserver la comparaison dans le tableau et les champs de prix, sans réintroduire de tarif dans la description ou le chapô.
- Avant livraison, contrôler la présence et la cohérence de cette comparaison dans les champs, le tableau et le rendu public lorsque l’article est publié. Une comparaison absente alors que les deux prix ont été vérifiés doit être corrigée avant de terminer.

### Tableau récapitulatif

- Pour chaque comparatif de produits, intégrer dès la rédaction une photo fidèle de chaque référence dans le corps du texte sous le sous-titre du produit, en dehors du tableau, avec un texte alternatif descriptif. Rendre la photo dans le texte et le nom du produit dans le tableau cliquables vers la même fiche via son lien /go/ vérifié. Préserver les identifiants affiliés.
- Vérifier le tableau sur mobile et ordinateur, les images, les destinations, le titre SEO, la méta-description, le H1 et les liens internes pertinents avant livraison. Signaler toute photo ou destination manquante.

- Pour chaque article consacré à une offre produit, placer après l'introduction un tableau compact comprenant, selon les informations disponibles : produit, prix promotionnel, prix de référence et nature de cette référence, économie en euros et en pourcentage, marchand, code promotionnel et conditions nécessaires.
- Calculer l'économie uniquement à partir de prix vérifiés.
- Si une information manque, écrire « Non communiqué » ou retirer le champ concerné au lieu de l'inventer.
- Adapter la présentation à la nature de l'article : les tests produits, guides, concours et offres gratuites ne nécessitent pas systématiquement un tableau de prix.
- Les expressions données par l'utilisateur comme consignes de travail, par exemple « prix avant/après », ne doivent jamais être recopiées telles quelles dans le titre, la description ou le texte public. Employer un vocabulaire éditorial naturel tel que « prix habituel », « prix conseillé » ou « prix promotionnel ».

### Liens affiliés, alias et boutons

- Ne jamais afficher de longue URL d'affiliation dans le corps public de l'article.
- Utiliser un alias interne existant de la forme `/go/<alias>`, par exemple `/go/amazon-ninja-flex`.
- Avant d'ajouter un nouvel alias, vérifier le mécanisme de redirection du projet et configurer sa destination réelle selon la convention existante, avec une redirection 302 lorsque c'est le fonctionnement prévu.
- Ne jamais insérer un alias inexistant et ne jamais inventer un lien d'affiliation.
- Appliquer `rel="sponsored nofollow"` au lien affilié effectivement rendu dans la page, y compris lorsqu'il passe par un alias interne. Conserver également `noopener` lorsque le composant ou la convention du site le prévoit.
- Utiliser un libellé explicite, par exemple « Voir l'offre chez Amazon ».
- Afficher une mention claire : « Lien affilié : Bons Plans Mania peut percevoir une commission sur les achats effectués via ce lien. »

### Utilité et fiabilité

- Expliquer à qui le produit convient, ses caractéristiques réellement utiles et les limites à connaître.
- Mentionner les frais de livraison et les conditions qui modifient le prix final lorsqu'ils sont connus.
- Ne jamais écrire « meilleur prix », « prix le plus bas » ou une affirmation équivalente sans comparaison vérifiée.
- Ne jamais présenter un produit comme testé personnellement si l'utilisateur n'a pas fourni son expérience.
- Si une donnée essentielle manque, la signaler clairement avant de préparer une version destinée à la publication.

### Contrôle avant livraison

- Avant de terminer un article, contrôler les prix, les calculs, les conditions, les dates, les images, les redirections et la présence de la mention d'affiliation.
- Vérifier que le titre public, le titre SEO, la description, le tableau et le corps de l'article ne se contredisent pas.
- Ne publier aucune donnée essentielle non vérifiée et ne présenter aucune supposition comme un fait.

## Classement des articles

- Une offre doit être retrouvable par son type de contenu, son univers et son marchand. La catégorie générale `bon-plan` ne remplace pas le classement dans une rubrique thématique.
- Classer les offres de box beauté dans `category: "box-beaute"` ; un simple tag « box beauté » ne suffit pas à les afficher dans cette catégorie. Conserver les concours, tests, codes promo et calendriers dans leur catégorie spécifique.
- Pour les offres générales, ajouter des tags de produit reconnus par la rubrique pertinente (Maison, Beauté, Bébé, Jouets, Mode, Tech, Jardin et animaux, Rentrée) et le tag du marchand réel. Vérifier les filtres des pages concernées plutôt que d’inventer un tag qui ne serait pas utilisé.
- Avant livraison, vérifier que l’article apparaît dans les sélections attendues, sans le forcer dans un univers sans rapport. Une correction de classement ne modifie ni les prix, ni les dates, ni la remontée de l’article.

## Choix automatique du modèle à chaque création

Choisir soi-même la présentation dès la rédaction, sans demander à Nathalie de la préciser. Respecter la maquette Guide Bons Plans Mania intégrée au projet. La présentation est indépendante de la catégorie éditoriale.

- **Comparatif** — pour départager plusieurs produits distincts par leurs caractéristiques, avantages, limites et prix, renseigner `presentation: comparatif`. Exemple : trois aspirateurs Dyson à comparer.
- **Sélection** — pour une collection thématique, saisonnière, par budget ou des idées cadeaux, renseigner `presentation: selection`. Exemples : cinq parfums Adopt ou six cadeaux Carrefour à moins de 20 €.
- **Bon plan classique** — pour une seule offre ou un seul produit, même vendu par plusieurs marchands, garder le modèle individuel sans champ `presentation`. Conserver les formats spécialisés des concours, tests et codes promo.

Pour les deux premiers modèles, utiliser le composant commun et les données `products` du frontmatter. Prendre comme exemples les guides `noel-thes-noirs-agrumes-kusmi-palais-des-thes` et `cadeaux-maitresse-atsem-cremes-mains-fin-ecole`. Ne pas recopier leurs prix ni ajouter de condition par URL. Si la copie de travail ne contient pas encore ces modèles, retrouver la version du projet qui les intègre avant de préparer le rendu.

Prévoir un titre commun, deux phrases d’introduction, une image de partage, des cartes crème et bordeaux équilibrées avec vraies photos cliquables, ALT descriptifs, marque, nom, format, critères distinctifs et conseil concret pour chaque public. Ajouter « Le conseil de Nathalie » sans inventer de test, de préférence personnelle ou de promotion. Réserver « Le choix de Nathalie » à une validation explicite. Aucun prix, bouton, titre automatisé ou bloc Amazon global ne doit privilégier la première référence.

Pour chaque offre, vérifier la variante, le vendeur, le stock, le prix, sa référence éventuelle, le port, les conditions et la date. Conserver les liens affiliés réels, leurs alias /go/, le suivi et la mention d’affiliation. Calculer en centimes. Ne proposer le comparatif port compris que si le scénario est comparable. Compter le port une seule fois pour une commande groupée vérifiée. Masquer le bouton et le total en cas de rupture. Si le prix manque, proposer de le vérifier chez le marchand sans inventer de chiffre. Conserver les mises à jour Amazon par ASIN.

Contrôler le rendu mobile et ordinateur, les photos, le clavier, les calculs, les liens et la destination depuis l’accueil. Garder les lectures associées pertinentes uniquement. Ne pas modifier rétroactivement les autres articles.

### Contrôle des modèles et reprise de l’existant

Respecter toute présentation explicitement demandée. Sinon, partir de la question du lecteur. Un tableau de prix peut accompagner une sélection. En cas d’ambiguïté réelle, indiquer le modèle conseillé et le point à trancher. Ne pas déduire le modèle à l’affichage à partir du nombre de liens.

Lire `docs/modeles-guides.md` et exécuter `npm run guides:check -- content/nom-du-guide.mdx` avant livraison. Résoudre ou expliquer les alertes, y compris si un article individuel comporte plusieurs vendeurs. Les contrôles techniques ne remplacent pas la vérification des fiches marchandes et du panier. Garder les sources et les dates par offre. Ne jamais présenter un contrôle impossible comme une rupture. Demander validation avant tout changement de produit, de vendeur ou d’affiliation.

Pour les articles existants, consulter l’inventaire et les présentations déjà appliquées. Après les trois pilotes, attendre la validation de Nathalie avant toute généralisation. Travailler ensuite par lots de dix maximum, sans doublons, avec URL, modifications et points à vérifier pour chaque lot. Préserver dates, catégories et archives. La validation visuelle ne vaut pas accord de publication.

## Comparateur permanent /meilleures-box-beaute

- Pour chaque création ou actualisation de fiche mensuelle dans `content/*.mdx` avec `category: "box-beaute"`, renseigner directement le bloc `boxEdition` de la fiche selon `docs/box-beaute.md`. Cette étape fait partie du contrôle marchand habituel, sans demande mensuelle supplémentaire. Le guide mensuel garde le slug `box-beaute-<mois sans accent>-<année>-comparatif`.
- Une seule saisie par édition. Ne plus compléter les listes TypeScript historiques. Les fiches renseignées remplacent la migration de décembre, même en attente de vérification. Pour une offre non confirmée, saisir pending, pour une fin anticipée renseigner unavailable ou endDate. Ne jamais supprimer ou archiver une fiche pour la retirer du comparateur.
- Utiliser les contrôles marchands existants, vérifier stock, prix, calendrier, port, reconduction, visuel et destination. Ni la date de modification ni un seul relevé de prix ne valent validation. Réserver les coups de cœur à une sélection approuvée par Nathalie.
- La publication habituelle avec génération des alias et export Next reconstruit le catalogue. Le mois de Paris et les dates limites sont appliqués à la lecture. Aucun push supplémentaire et aucune tâche mensuelle. Exécuter `node --require tsx/cjs scripts/test-box-plans.ts` et vérifier la présence des nouvelles formules et des bons alias dans `out/meilleures-box-beaute/catalogue.json`.

## Décision de Nathalie du 16 décembre 2026 — reprise Amazon

Cette règle prime sur toute reprise plus large des contenus déjà publiés. Distinguer une nouvelle publication d’une mise à jour par son historique, jamais par la seule date updated. Pour toute nouvelle offre, choisir spontanément le modèle selon l’intention, chez tous les marchands (produit individuel, offres groupées indépendantes, code promo réel, offre sous conditions). Préserver les modèles éditoriaux spécifiques.

- Pour l’existant, commencer par un inventaire en lecture seule des seuls bons plans Amazon publiés, actifs, non échus et à prix automatique. Vérifier la destination réelle /go, l’identifiant affilié, l’ASIN et la variante (taille, format, couleur, lot, état), le vendeur, le relevé daté et son affichage. Un tag ou une suggestion Amazon ne suffit pas. Isoler les liens courts non résolus, conflits de prix et données manquantes. Plusieurs produits Amazon exigent chacun un suivi indépendant.
- Ne toucher ni aux fiches hors Amazon, ni aux offres mixtes, sélections, comparatifs, guides, archives, brouillons, offres terminées, cockpit ou lots en attente. Aucun effet de bord par composant partagé. Conserver les URL, dates, ASIN, paramètres d’affiliation, canoniques, référencement, consentement et suivi. Ne jamais republier ou archiver sur la seule variation du prix.
- Pour chaque nouveau bon plan Amazon, utiliser le relevé automatique de la variante exacte, de la même devise et du même vendeur pour toutes les surfaces. Garder titre, SEO, fil d’Ariane et texte stables sans montant périssable inscrit en dur. Calculer en centimes et préciser la nature de la référence. Si la remise disparaît, retirer la promesse et demander une revue. Distinguer donnée expirée, échec de contrôle et rupture confirmée. Respecter les seuils existants. Signaler un lien mort, une hausse importante ou une variante différente sans inventer de tarif ni de disponibilité.
- Premier pilote privé limité à la Ninja ES601EU. Montrer à Nathalie le rendu mobile et ordinateur. Aucune généralisation avant validation explicite, puis lots de dix maximum contrôlés séparément. Une validation visuelle ne vaut jamais publication.

Pour une fiche individuelle Amazon à prix automatique, suivre le modèle de amazon-ninja-luxe-cafe-premier-es601eu-2026 avec deal.kind = single, reference, basis et tip. Conserver amazonAsin et affiliateUrl. Ne pas forcer de prix manuel. Vérifier la concordance du lien, du modèle et du prix avant chaque publication.

### Calendriers de l’Avent
Pour toute nouvelle fiche produit de catégorie calendrier-avent, suivre docs/calendriers-avent.md et renseigner advent pour le bon millésime. Vérifier chaque variante, vendeur, échéance et alias /go, conserver les prix Amazon automatiques et protéger les surprises. Aucun report de prix ou de stock entre éditions. Conserver les pages historiques et faire valider les aperçus locaux avant publication.

## Présentation des bons plans Amazon individuels actifs

- Utiliser le modèle commun avec un titre produit court et naturel. Préférer deux lignes équilibrées sur ordinateur, sans limite de lignes ni troncature. Garder la police du site, une taille réduite d’environ 25 % et une graisse plus légère.
- Pour chaque création, renseigner au besoin `amazonDisplay.title`, `amazonDisplay.detail` (variante et référence fabricant séparées par un point médian) et `amazonDisplay.intro` (conseil concret sans répéter le titre). Exemple de titre « Trottinette pliable Spider-Man de Stamp » et de détail « Bleue · Réf. SM250042 ». Ne rien inventer.
- Afficher Amazon et donner la priorité au prix automatique en bordeaux. Ne jamais afficher l’ASIN en texte public. Le conserver dans les champs techniques, les appels de prix et le suivi. Conserver photos, boutons, état du stock, livraison et date de contrôle.
- Préserver URL, dates, SEO, données structurées, affiliation et cockpit. Exclure archives, sélections, comparatifs, autres marchands et catégories. Contrôler les rendus ordinateur et mobile avant livraison.

### Généralisation Amazon aux cartes et fiches individuelles
Pour toute offre Amazon individuelle active, ancienne ou nouvelle, utiliser la même présentation sur sa fiche, ses cartes, les listes, les recommandations et l’accueil. Réutiliser amazonHeading et AmazonCardTitle, y compris via cardFields. Garder les montants dans le bloc prix, sans les ajouter au titre affiché. Préserver les données de référencement, les conditions commerciales, les exclusions de prix, les URL et le suivi. Ne déduire aucun prix ou ASIN d’un lien court non résolu. Exclure archives, brouillons, offres groupées, sélections, comparatifs et autres marchands.

Les fiches Amazon individuelles anciennes et futures doivent utiliser le composant DealPilot validé sur la trottinette Stamp, y compris son bloc Price, le calcul de l’économie, la référence et le bouton bordeaux. Ne pas réintroduire un deuxième bloc AmazonLiveOffer pour ces fiches. Garder les exceptions de prix et d’affiliation. Vérifier côte à côte une ancienne fiche et le modèle Stamp sur mobile et ordinateur.

## Extension du modèle Stamp à toutes les enseignes

Cette décision remplace la restriction de présentation à Amazon et la limite du pilote. Pour chaque bon plan individuel actif, ancien ou futur, utiliser DealPilot sur la fiche et ProductCardTitle via productHeading et cardFields sur les cartes, sur ordinateur et mobile. Afficher l’enseigne réelle, le titre allégé, les variantes et références en sous-titre, le prix bien visible et le bouton bordeaux avec suivi /go/. Garder les conditions et le conseil existant. Renseigner contentType: product pour une nouvelle fiche individuelle et productDisplay pour préciser au besoin title, detail et intro. Préserver les données SEO, les dates, les prix automatiques Amazon et les règles de chaque vendeur. Exclure archives, brouillons, sélections, comparatifs, guides et formats spécialisés.

## Titres des produits dans les listes de catégorie

Pour chaque nouvelle catégorie et chaque catégorie retravaillée, reprendre le modèle de la liste Tech. Placer la classe `bpm-category-offers` sur la section qui contient les cartes horizontales. Tous les posts présents et futurs de cette liste héritent du titre produit agrandi avec son prix (18 px sur mobile à 20 px sur ordinateur). Conserver le prix en bordeaux. Ne pas agrandir le titre principal de la page, les informations secondaires ni les titres des fiches individuelles. Vérifier le rendu sur ordinateur et mobile.
- Afficher le prix actuel une seule fois dans le titre des offres individuelles, y compris les prix Amazon relevés autorisés par le modèle lorsque le stock est inconnu. Conserver les délais et prix de référence sous le texte. Ne jamais afficher de prix périmé ou en rupture.
- Dans les listes de catégorie, garder le bouton « Profiter de l’offre » en bas à droite, même sans prix barré ni remise ou lorsque le bouton passe sur une nouvelle ligne.

## Tests gratuits — décision du 18 décembre 2026

- Pour la rubrique `test-gratuit`, attendre la validation visuelle des maquettes Cattier, Cybex COYA, Collosol et catégorie avant toute généralisation. Pas de publication sans accord. Après validation, appliquer le modèle commun à toutes les campagnes éligibles existantes et futures, y compris accueil, recherche et suggestions. Préserver les URL, dates, contenus utiles, SEO, données structurées pertinentes, liens officiels et affiliés via /go, suivi, cockpit et autres catégories.
- Utiliser les vraies photos, un titre court sans répétition ni identifiant, la marque, la plateforme, l’univers, les places, la clôture et les engagements vérifiés. Carte crème et blanche, bouton bordeaux « Découvrir le test → » aligné. Fiche avec photo à gauche, résumé et « Je souhaite candidater → » à droite, empilés sur mobile. Ni prix de vente ni livraison générique. Distinguer valeur annoncée, sélection, échantillon, remboursement et concours. Ne jamais garantir un envoi.
- Distinguer impérativement clôture, sélection, période d’essai et publication. Seule une vraie clôture permet de calculer en heure de Paris les badges de délai et la fin automatique. Sans clôture connue, suivre dans le cockpit pour vérification sans présumer le statut. Après clôture, retirer des listes actives, conserver la fiche, afficher « Candidatures terminées », neutraliser tous les liens de candidature et proposer des tests ouverts pertinents.
- N’afficher que les badges documentés. Ne jamais déduire une absence d’obligation du silence d’une fiche. Prévoir recherche, compteur, réinitialisation et filtres sur tout le catalogue avant pagination (univers, engagements, achat, plateforme, marque, date, places). Limiter les doublons entre incontournables, nouveautés, derniers jours, sans réseaux sociaux et catalogue complet. Masquer les sections vides. Contrôler ordinateur, mobile, liens, dates et inventaire chiffré.
- Maquette validée. Utiliser le champ MDX `campaign` pour compléter les données vérifiées (voir `src/lib/test-campaign.ts` et les exemples dans `test-campaigns.json`). b = marque, p = plateforme, n = nom court, t = engagements, q = places, r = participation, w = période d’essai, u = index dans univ, c = indices dans conditions (à partir de zéro). Utiliser endDate pour la clôture uniquement et campaign.selection pour la sélection. Ne pas recopier le classement des trois pilotes.

## Jeux concours — maquette privée, validation visuelle requise
- Attendre la validation des quatre pilotes (Cosmopolitan Noël, Maxi Parc Astérix, Le Slip Français, P’tit Louis) avant généralisation. Préserver le lot en attente, les autres rubriques, URL, dates, SEO, données structurées, liens officiels, /go et suivi. Après validation, appliquer la présentation concours aux fiches et cartes anciennes et futures, accueil, recherche et suggestions compris.
- Vraie photo du lot, titre court sans date répétée, organisateur, conditions, valeur individuelle distincte de la dotation totale, gagnants, fréquence et clôture vérifiés. Ne déduire ni gratuité ni tirage ni absence de réseaux du silence du règlement. Distinguer cadeaux et coupons. Conserver règlement et contenu après clôture, retirer le bouton et les cartes actives, suggérer des jeux ouverts. Respecter l’heure et le fuseau du règlement, distinguer tirage et clôture.
- Favoris et suivi de participation locaux, explicites, réversibles, sans inscription. Rejeu seulement selon règlement et justificatif distinct si nécessaire. Filtrer le catalogue entier avant pagination. Masquer les sections vides et limiter les doublons. Contrôler mobile, ordinateur, persistance, rejouabilité et échéances. Suivi privé des échéances, liens suspects, dates manquantes et prochain contrôle.
- Maquette Jeux concours validée. Utiliser le modèle commun pour chaque concours. Compléter le champ contest du frontmatter selon src/lib/contests.ts avec les seuls éléments vérifiés. Utiliser cents pour la valeur individuelle en centimes, jamais la dotation cumulée. Modes et types utilisent les indices des listes modes et gifts. Réserver replay: true et le mode 8 à un rejeu quotidien confirmé. Ajouter le mode 1 en cas d’achat obligatoire. Indiquer une heure connue dans endDate en ISO avec décalage explicite. Ne jamais copier le rang des quatre pilotes.
- Si un règlement se contredit sur la fréquence, ne pas proposer le rejeu. Ne pas utiliser un mot isolé comme preuve de la mécanique ou de l’achat, notamment dans les formulations négatives. Garder les rappels du cockpit distincts du suivi personnel des lecteurs.

## Recherche, alertes et cockpit
- Pour chaque publication, contrôler dans la recherche le nom exact, la marque, le modèle, le marchand, les tags utiles et la catégorie. Ajouter les variantes linguistiques réutilisables dans src/lib/search-dictionary.ts. Ne jamais corriger approximativement une référence chiffrée.
- Renseigner une véritable date de fin uniquement si elle est vérifiée. Documenter les conditions dans le texte et les champs campaign ou contest. Ne jamais déduire une absence d’obligation par défaut. Exclure les archives et campagnes closes de la recherche active et des alertes.
- Distinguer prix d’achat vérifié et daté, montant conditionnel, valeur du lot et référence. N’utiliser que le bon ASIN et le relevé automatique admissible. Tester les deux limites du budget en centimes. Conserver les cartes partagées, les liens /go et le raccourci de la Fabrique à Cadeaux.
- Tester la recherche au clavier, sur mobile et ordinateur, et les filtres avant pagination. Mesurer seulement les recherches validées avec consentement, sans texte libre, IP ou coordonnées. Garder les statistiques et les décisions éditoriales derrière l’authentification serveur. Toute idée reste à vérifier. Tester les alertes avec un transport simulé sans message aux visiteurs.

## Codes promo • règle permanente
Pour chaque marque et chaque nouvelle publication, alimenter le catalogue typé code-promo-offers ou codes-permanents-data et la présentation commune PromoBoard, y compris les pages marchands. Conserver les identifiants, les destinations exactes et les alias /go/. Décrire dans details la catégorie, le logo local officiel autorisé, les restrictions et les attributs établis. Ne dater que les contrôles réellement effectués. Réserver tested au panier effectivement testé, merchant à une communication identifiée. Par défaut, reconfirmer. Horaires ISO avec décalage explicite ou dernier jour inclus à Paris. Renseigner minimum en centimes (0 exclusivement si absence de seuil confirmée), percent ou euros (centimes) uniquement pour un montant certain sur un sous-total éligible. Exclure les promesses de cumul et les avantages variables. Pas de remontée automatique après un signalement. Vérifier les filtres, les trois positions, les dates, le consentement, les redirections et le rendu sur téléphone et ordinateur. Les corrections de codes sont indépendantes des articles, des archives et des lots éditoriaux.

## Cartes d’accueil et nouvelles publications

- Appliquer systématiquement le modèle commun aux nouvelles offres individuelles, toutes marques confondues. Renseigner contentType: product et les données de présentation adaptées. Afficher le prix admissible une seule fois en haut dans le titre, la photo réelle, le marchand, la variante et le bouton bordeaux à droite. Conserver les prix Amazon dynamiques. Distinguer une remise différée du prix payé.
- Dans les mises en avant, les blocs marchands et les dernières offres, la photo, le titre et le bouton d’un produit unique ouvrent la même destination affiliée /go/ vérifiée, même si le prix manque. Garder un accès distinct aux détails. Vérifier la référence finale, les conditions, le suivi et la validité du lien. Réserver supportAliases aux liens secondaires vérifiés. Ne jamais choisir arbitrairement un produit parmi plusieurs.
- Garder les sélections, comparatifs, guides, tests et concours sur leurs pages appropriées. Contrôler le rendu compact des cartes de l’accueil sur ordinateur et mobile.
- Avant chaque push, exécuter le contrôle scripts/test-home-destinations.ts avec tsx et vérifier les nouvelles cartes dans le rendu. Contrôler après déploiement les redirections et les pages publiques. Signaler les contrôles bloqués.
