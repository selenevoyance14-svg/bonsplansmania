# Pilotage et fiabilité de La Fabrique à Cadeaux

Version du 30 novembre 2026. Livraison autorisée par la demande « push » après prévisualisation.

## Administration

`/administration/cadeaux`, accessible depuis le cockpit des bons plans. Rapport de données publiques du catalogue, `noindex, nofollow, noarchive`. Aucun secret, lien de tracking brut ou donnée de visiteur n’est transmis à cette page.

- Manques par marque (y compris celles des anciennes fiches), licence, catégorie, budget, âge et occasion.
- Objectifs éditoriaux de 5, 7 ou 10 produits selon le sujet, indiqués explicitement.
- Chaque sujet montre les produits récents compatibles et le nombre restant à trouver ; les prix inconnus sont exclus des budgets.
- Recherche, filtres, copie d’un brief ou des vingt premières pistes ; texte sélectionnable si le presse-papiers est bloqué.
- Suggestions d’articles groupés = sujets à rechercher, pas promesse d’un nombre d’offres disponibles. Réduire le titre final si moins d’offres sont vérifiées.
- Les contrôles en retard sont proposés sans modification automatique de l’article ou de sa date.
- Le rapport se recalcule à chaque construction du site ; `npm run audit:gifts` produit aussi les rapports locaux `reports/gift-coverage/pilot.json` et `pilot.md`.

## Délais par marchand

`src/lib/gift-freshness.ts` centralise les objectifs : Amazon 24 h ; Cdiscount/Carrefour/Darty/Boulanger/Leclerc/Prozis/Sport-Outlet 48 h ; box beauté et certaines enseignes promotionnelles 72 h ; boutiques Clarins/Nuxe/Rituals/Caudalie/Baïja/L’Occitane 168 h ; autre marchand 120 h.

Les relevés éditoriaux n’ont généralement pas d’heure : le calcul utilise le début de la date en heure d’hiver française, par prudence. La date de fin, si connue, coupe avant ce délai. Un contrôle d’accessibilité ne renouvelle jamais un prix. Aucun prix n’est reconstitué lorsque la dernière observation ne concerne que la disponibilité.

Les règles de vitrines sont appliquées à la construction et réévaluées dans le navigateur toutes les minutes ; un article ancien n’est pas supprimé et reste dans les listes personnelles, avec un avertissement de revérification. Les économies ne sont retenues que si la référence actuelle reste documentée et récente.

Le moniteur `workers/alerts` existant reçoit `reviewHours` dans son catalogue. Il choisit les liens échus par échéance, en privilégiant les fiches jamais contrôlées. Il conserve ses quatre lots de trente liens par jour et ses quotas existants. Ces délais sont donc des **cibles**, pas une garantie de contrôler 7 000 articles chaque jour. Les blocages HTTP ne sont pas assimilés à une promotion expirée. L’index de planification ne contient que des slugs et des horodatages.

La modification du worker fait partie de la livraison autorisée après prévisualisation. Un simple push du site ne déploie pas nécessairement ce worker distinct.

## Pertinence et diversité

Les consommables ménagers et équipements peu adaptés aux cadeaux restent exclus sauf recherche explicite. La pertinence initiale utilise destinataire, âge, intérêts, occasion et potentiel cadeau. Les vitrines se diversifient ensuite entre marques, marchands et univers, avec une pénalité pour des titres de produits très proches. Ce réordonnancement ne modifie jamais l’éligibilité, les prix ni les liens. Les tris explicites de l’assistant (prix, économies, nouveautés) restent disponibles.

## Statistiques

Aucune API payante ni base de données supplémentaire. Les événements cadeaux reposent sur `window.gtag` déjà présent :

| Événement | Usage |
|---|---|
| `gift_search` | Recherches soumises, par facettes reconnues et tranche de budget |
| `gift_search_empty` | Sous-ensemble des recherches à zéro résultat |
| `gift_collection` | Ouverture d’une collection ou d’un filtre de découverte |
| `gift_affiliate_click` | Clic sur une offre depuis une vitrine cadeaux |

L’option est désactivée par défaut. Une autorisation locale facultative et révocable est requise ; Do Not Track et Global Privacy Control restent prioritaires. Aucun texte de recherche libre, prénom, contenu de liste, âge précis ou budget personnel n’est envoyé. Les mots inconnus sont seulement signalés par un booléen. Les identifiants de produits/collections et les marques proviennent du catalogue. Aucune modification du fonctionnement général de Google Analytics ailleurs sur le site n’est incluse.

Les nouvelles statistiques ne seront disponibles qu’après publication, consentement de visiteurs et collecte réelle. Le tableau de pilotage n’a pas d’accès direct au compte GA4 : il permet de lire localement un export agrégé JSON, avec dates et compteurs, sans aucun envoi au serveur ni sauvegarde persistante. Aucun compteur de démonstration n’est affiché comme réel. Une famille d’événement doit utiliser une seule dimension pour ne pas doubler les interactions ; les recherches sans résultat sont déjà comprises dans toutes les recherches. Ces clics ne sont pas des ventes ou des commissions.

## Maillage et référencement

Un lien contextuel est ajouté par le gabarit aux articles actifs pertinents de beauté, jouets, mode, gourmandises et loisirs créatifs. Il présélectionne un univers reconnu dans `/idees-cadeaux?univers=…`. Les articles ne sont pas réécrits ni remontés. Les contenus expirés et ménagers ne reçoivent pas ce lien. La page permanente conserve sa canonical sans paramètres ; la page Noël conserve son URL et sa canonical distincte.

## Fonctions préservées

Questionnaire, recherche libre, collections, photos, tris, bouton surprise, listes familiales, état choisi/acheté, montants payés, export/import, impression, stockage `bpm-gift-list-v1`, routes `/go/` et mentions affiliées. Les calculs monétaires sont arrondis au centime dans les totaux, sans inventer les prix manquants.
