# Comparatifs et sélections

## Choisir selon le besoin

- **Comparer des produits sur les mêmes critères** — `presentation: comparatif`, comme les [trois thés Earl Grey](../content/noel-thes-noirs-agrumes-kusmi-palais-des-thes.mdx).
- **Réunir des idées par thème, occasion ou budget** — `presentation: selection`, comme les [crèmes mains](../content/cadeaux-maitresse-atsem-cremes-mains-fin-ecole.mdx) ou les [parfums Adopt](../content/noel-adopt-3-parfums-30ml-2026.mdx).
- **Un produit chez plusieurs vendeurs** — [offre individuelle](consignes-editoriales.md) sans champ `presentation`.

La catégorie « comparatif » ne suffit pas à activer les cartes : renseigner `presentation: comparatif` et `products` pour une comparaison de plusieurs références, ou `presentation: selection` selon l’intention. Ne pas convertir automatiquement les anciens articles sur la seule catégorie.

Respecter le format demandé et la catégorie. Le nombre de liens ne décide pas du modèle. Consulter l’inventaire lors d’une reprise. Réutiliser la structure des pilotes sans copier leurs textes, montants, dates ou identifiants.

## Nouveaux comparatifs Amazon — modèle par défaut

Utiliser le modèle de départ [comparatif Amazon](templates/comparatif-amazon.mdx), ou créer le brouillon avec :

```sh
npm run guide:amazon -- nom-du-comparatif "Titre du comparatif"
```

La commande crée un nouveau fichier en brouillon (`published: false`), avec `presentation: comparatif` et `comparisonModel: beurer`. Elle refuse d’écraser un fichier existant. Compléter les descriptions, les photos réelles, au moins deux produits et leurs offres exactes, le conseil de Nathalie, les conditions, les sources et les liens internes ; vérifier les ASIN et les alias avant toute publication. Aucun prix, stock, marchand ou frais n’est inventé par le modèle.

Ce modèle reprend les cartes crème et bordeaux, le prix unique par carte, les références justifiées, les boutons, les détails repliables, le conseil et le tableau du comparatif Beurer fourni comme référence. Le tableau reprend les offres Amazon avec photo, nom, format, repères et prix synchronisés depuis le même relevé que les cartes. Une référence absente, inférieure, égale ou périmée retire le prix barré et l’économie de toutes ces surfaces.

Les anciens articles sans `comparisonModel: beurer` gardent leur présentation : aucun basculement par catégorie, date ou détection automatique. Leur conversion exige une reprise expressément confiée. La validation des relevés Amazon reste active pour éviter un repli vers des montants manuels ou périmés.

## Présentation validée

Un H1 commun, deux phrases d’introduction, une image de partage, des cartes crème et bordeaux équilibrées. Réserver les prix et les boutons aux produits concernés. Aucun bloc Amazon global pour le premier produit. Ajouter « Le conseil de Nathalie » dans `tip`. Réserver « Le choix de Nathalie » à son accord. Mention d’affiliation en fin de texte.

Pour chaque référence, indiquer à qui elle convient. Dans un comparatif, placer une vraie photo sous chaque sous-titre produit, hors tableau. Dans le tableau, la photo et le nom du même produit ouvrent le même `/go/` vérifié.

## Produits et prix avant/après

1. Dans `products`, au moins deux `id` distincts. Par produit, remplir `brand`, `name`, `format`, `photo`, `alt`, `advice` (critères), `detail` (limites) et `offers`.
2. Par offre, renseigner `merchant`, `alias` sans préfixe, `checked` (date ISO entre guillemets), disponibilité et montants vérifiés en centimes (`cents`, `shipping`). Pour Amazon, ajouter `asin` et préserver les prix dynamiques. Garder les liens affiliés existants. Préciser mode, adresse type et conditions dans `note`.
3. **Cartes hors Amazon.** Activer `livePriceComparison: true` à la racine de la fiche comme dans la [sélection YesStyle](../content/bon-plan-yesstyle-5-laits-demaquillants-coreens-2026.mdx). Renseigner par offre `reference` en centimes et `basis` uniquement sur preuve. Contrôler le prix barré, le prix actuel unique et les économies en euros et en pourcentage directement sur chaque carte éligible.
4. **Cartes Amazon du modèle Beurer.** Dans les nouveaux comparatifs portant `comparisonModel: beurer`, l’affichage fonctionne automatiquement dès que l’offre possède son `asin`, sans `livePriceComparison` : le prix, la référence et la disponibilité proviennent du même relevé vivant validé. La référence supérieure est barrée et qualifiée « Prix de référence Amazon (nature non précisée) », avec l’écart en euros et en pourcentage. Aucun prix ou stock saisi dans le MDX ne sert de repli Amazon, y compris si l’ASIN manque. Sans référence supérieure, aucun prix barré ni économie ; avec un relevé périmé, incohérent, manquant ou un stock inconnu, inviter à vérifier le prix ; une rupture confirmée masque le bouton et les montants. La date affichée est celle du relevé Amazon. Ne qualifier « ancien prix » ou « prix conseillé » qu’avec une source établissant cette nature.
5. Si prix ou port inconnu, omettre la valeur et inviter à la vérifier. Expliquer l’alerte du contrôle sans saisir zéro par défaut. Réserver `available: false` aux ruptures confirmées, masquer bouton et total. Omettre `available` si le contrôle échoue. Réserver `localPrice` à un prix local vérifié et identifié.
6. `quantity` compte les exemplaires identiques par commande, 1 pour des produits différents. `shipping` couvre cette quantité. Compter une seule fois le port d’un panier groupé confirmé. Comparer les coûts livrés uniquement à conditions comparables. `budget` est facultatif. `volumeMl` indique le volume total du lot. Pour 20 tasses à 2 g sur 100 g, `portion.count` vaut 40 et `portion.capacity` vaut 100.

## Vérification

- `npm run guides:inventory` prépare `reports/inventaire-guides.json` sans modifier les contenus. Contrôler les quantités estimées après regroupement des liens et ASIN.
- `npm run guides:check -- content/nom-du-guide.mdx` vérifie la fiche. Pour un lot, passer les chemins ou définir `GUIDE_BASE`. Corriger ou expliquer les alertes.
- `npm run test:guides` contrôle les modèles et prix. Vérifier également vendeurs, variantes, redirections, port, panier et rendu au clavier, sur téléphone et ordinateur. Signaler les contrôles impossibles.
