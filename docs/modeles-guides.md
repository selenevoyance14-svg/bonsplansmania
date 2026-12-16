# Choisir la présentation d’un article

Si la personne hésite entre trois aspirateurs, comparer les trois sur des critères communs (sols, autonomie, entretien, budget livré). Si elle veut six cadeaux à moins de 20 €, sélectionner des idées en expliquant pour qui et pourquoi. Pour un seul aspirateur chez deux marchands, conserver le bon plan classique sans champ presentation. Garder la catégorie éditoriale. Les tests, concours et codes conservent leur format.

## Exemples complets à copier

- [Comparatif des trois Earl Grey](../content/noel-thes-noirs-agrumes-kusmi-palais-des-thes.mdx) avec plusieurs marchands et un calcul par portion.
- [Sélection de trois crèmes](../content/cadeaux-maitresse-atsem-cremes-mains-fin-ecole.mdx) avec trois exemplaires du même produit.
- [Sélection de parfums](../content/noel-adopt-3-parfums-30ml-2026.mdx) avec une offre de panier distincte du prix par flacon.

Copier la structure, remplacer tous les produits, identifiants, montants, sources, dates, alias et textes. Conserver un seul H1, deux phrases de description, le visuel de partage et la mention d’affiliation en fin de texte. Écrire les critères distinctifs dans advice et les limites dans detail. Le champ tip contient le conseil de Nathalie. Ne pas inventer d’avis.

## Données

Le champ presentation vaut comparatif ou selection. Le tableau products contient au moins deux id distincts. Chaque fiche porte brand, name, format, photo, alt, advice et offers. Une offre porte merchant, alias (sans /go/), checked (date ISO entre guillemets), available, cents, shipping et, pour Amazon, asin. Déclarer la vraie URL dans affiliateUrl avec affiliateAlias ou dans le mapping manuel. Chaque vendeur a son alias. Garder les liens affiliés existants. Préciser mode, adresse type et conditions dans note. Les montants sont en centimes. Une remise exige une référence documentée dans reference et basis.

quantity indique le nombre d’exemplaires identiques par commande. shipping est le coût total du port pour cette quantité. Pour une sélection de produits différents, conserver quantity à 1 et détailler séparément les conditions du panier. Pour un comparatif, n’utiliser le sélecteur de port que si les scénarios sont comparables. budget est facultatif. Pour 20 tasses à 2 g par boîte de 100 g, portion.count vaut 40 et portion.capacity vaut 100.

Omettre cents ou shipping si inconnu. available vaut false uniquement pour une rupture confirmée. Omettre ce champ si le contrôle échoue. Ne jamais compter un port inconnu comme gratuit. Contrôler l’affichage au clavier, sur téléphone et ordinateur, y compris pour chaque vendeur. Vérifier la redirection 302 et les calculs après changement de prix.

## Contrôle local

La commande npm run guides:check examine les fichiers modifiés et les nouveaux articles. Elle émet des avertissements avant compilation. Pour plusieurs commits, préciser GUIDE_BASE avec le commit de départ ou passer les chemins MDX en arguments. npm run guides:inventory produit reports/inventaire-guides.json sans modifier les contenus. Les quantités approximatives sont des destinations distinctes après dédoublonnage des ASIN et liens. Vérifier manuellement les variantes, les sélections thématiques et les vendeurs multiples avant toute reprise.
