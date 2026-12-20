# Comparatifs et sélections

## Choisir selon le besoin

- **Comparer des produits sur les mêmes critères** — `presentation: comparatif`, comme les [trois thés Earl Grey](../content/noel-thes-noirs-agrumes-kusmi-palais-des-thes.mdx).
- **Réunir des idées par thème, occasion ou budget** — `presentation: selection`, comme les [crèmes mains](../content/cadeaux-maitresse-atsem-cremes-mains-fin-ecole.mdx) ou les [parfums Adopt](../content/noel-adopt-3-parfums-30ml-2026.mdx).
- **Un produit chez plusieurs vendeurs** — [offre individuelle](consignes-editoriales.md) sans champ `presentation`.

Respecter le format demandé et la catégorie. Le nombre de liens ne décide pas du modèle. Consulter l’inventaire lors d’une reprise. Réutiliser la structure des pilotes sans copier leurs textes, montants, dates ou identifiants.

## Présentation validée

Un H1 commun, deux phrases d’introduction, une image de partage, des cartes crème et bordeaux équilibrées. Réserver les prix et les boutons aux produits concernés. Aucun bloc Amazon global pour le premier produit. Ajouter « Le conseil de Nathalie » dans `tip`. Réserver « Le choix de Nathalie » à son accord. Mention d’affiliation en fin de texte.

Pour chaque référence, indiquer à qui elle convient. Dans un comparatif, placer une vraie photo sous chaque sous-titre produit, hors tableau. Dans le tableau, la photo et le nom du même produit ouvrent le même `/go/` vérifié.

## Produits et prix avant/après

1. Dans `products`, au moins deux `id` distincts. Par produit, remplir `brand`, `name`, `format`, `photo`, `alt`, `advice` (critères), `detail` (limites) et `offers`.
2. Par offre, renseigner `merchant`, `alias` sans préfixe, `checked` (date ISO entre guillemets), disponibilité et montants vérifiés en centimes (`cents`, `shipping`). Pour Amazon, ajouter `asin` et préserver les prix dynamiques. Garder les liens affiliés existants. Préciser mode, adresse type et conditions dans `note`.
3. **Cartes hors Amazon.** Activer `livePriceComparison: true` à la racine de la fiche comme dans la [sélection YesStyle](../content/bon-plan-yesstyle-5-laits-demaquillants-coreens-2026.mdx). Renseigner par offre `reference` en centimes et `basis` uniquement sur preuve. Contrôler le prix barré, le prix actuel unique et les économies en euros et en pourcentage directement sur chaque carte éligible. Ce réglage ne pilote pas Amazon.
4. Si prix ou port inconnu, omettre la valeur et inviter à la vérifier. Expliquer l’alerte du contrôle sans saisir zéro par défaut. Réserver `available: false` aux ruptures confirmées, masquer bouton et total. Omettre `available` si le contrôle échoue. Réserver `localPrice` à un prix local vérifié et identifié.
5. `quantity` compte les exemplaires identiques par commande, 1 pour des produits différents. `shipping` couvre cette quantité. Compter une seule fois le port d’un panier groupé confirmé. Comparer les coûts livrés uniquement à conditions comparables. `budget` est facultatif. `volumeMl` indique le volume total du lot. Pour 20 tasses à 2 g sur 100 g, `portion.count` vaut 40 et `portion.capacity` vaut 100.

## Vérification

- `npm run guides:inventory` prépare `reports/inventaire-guides.json` sans modifier les contenus. Contrôler les quantités estimées après regroupement des liens et ASIN.
- `npm run guides:check -- content/nom-du-guide.mdx` vérifie la fiche. Pour un lot, passer les chemins ou définir `GUIDE_BASE`. Corriger ou expliquer les alertes.
- `npm run test:guides` contrôle les modèles et prix. Vérifier également vendeurs, variantes, redirections, port, panier et rendu au clavier, sur téléphone et ordinateur. Signaler les contrôles impossibles.
