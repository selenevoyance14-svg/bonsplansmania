# Articles et cartes

Respecter le format demandé. Appliquer la section utile et les [prix avant/après](../AGENTS.md#prix-avant-et-après). Pour plusieurs produits, suivre les [modèles groupés](modeles-guides.md). Pour une box, un calendrier, un test, un concours ou un code, suivre [la rubrique](consignes-rubriques.md).

## Aucun brouillon laissé sans réponse

Traiter chaque lien reçu. Dès qu’une offre bloque, prévenir Nathalie dans la conversation avec le produit, le marchand, la raison précise et les solutions vérifiées. Ne pas attendre le push. Résoudre ce qui peut l’être dans le périmètre autorisé. Si une décision reste nécessaire, la demander et garder le point visible dans les bilans suivants jusqu’à résolution. Ne jamais publier une offre douteuse, supprimer un brouillon ou archiver une fiche pour solder le lot sans autorisation.

## Un produit, même vendu par plusieurs marchands

- **Fiche.** Suivre [Stamp](../content/amazon-stamp-trottinette-spider-man-sm250042-2026.mdx). Garder la photo, la typographie allégée, le conseil et le bouton bordeaux. Utiliser `contentType: product`, `DealPilot` et `Price` selon le modèle. Aucun traitement propre à une URL.
- **Titre.** Un seul H1, idéalement deux lignes équilibrées sans couper le titre. Conserver la police et la taille réduite du modèle Stamp. Garder les titres validés. Pour un nouveau bon plan, viser 40 à 55 caractères, 60 maximum sauf justification, espaces et éventuel prix dynamique compris. Placer variante et référence en sous-titre.
- **Texte.** Trois ou quatre phrases pour présenter usage, atouts et limites. Chapô sans prix. Montrer le prix dans son bloc et résumer produit, vendeur, comparaison, port, code, conditions et date dans un seul tableau compact.
- **Cartes.** Réutiliser `productHeading`, `cardFields` et `ProductCardTitle`. Conserver photo, enseigne, variante, prix, économies et bouton à droite. Cartes horizontales selon le [modèle Tech](../src/app/bons-plans-tech/page.tsx) (`bpm-category-offers`) avec titre de 18 px sur mobile à 20 px sur ordinateur, prix bordeaux, délais, référence et bouton « Profiter de l’offre » en bas à droite, même sans remise.
- **Accueil.** Dans les mises en avant, blocs marchands et dernières offres, photo, titre et bouton d’un produit unique ouvrent le même `/go/` vérifié, même sans prix. Garder un lien distinct vers les détails. Les contenus groupés ou éditoriaux ouvrent leur article.

## Calcul et vérification

Vérifier format, quantité, état, stock, port, code, seuil, carte, abonnement et échéance. Distinguer prix payé, remise immédiate, avantage différé, valeur du lot et coût livré. Une idée de sélection ne prouve aucune promotion.

- Afficher « Conditions d’abonnement » uniquement si le tarif proposé exige un abonnement confirmé. Pour un achat sans abonnement, garder le prix et le bouton d’achat. Une option, une newsletter ou la livraison Prime ne suffisent pas. Préciser « Prix réservé aux membres Prime » seulement si le prix l’exige.

- Réserver « ancien prix » à un prix de vente antérieur établi. Identifier un prix barré marchand ou un prix conseillé comme tel. Pour une autre base, décrire l’écart sans annoncer une promotion.
- Calculer en centimes sur une même quantité. Si référence vérifiée > prix actuel > 0, économie = référence − prix actuel, pourcentage = 100 × économie / référence. Exemple fictif — ~~50 €~~ **35 €** · 15 € d’économie (−30 %).
- Sans référence fiable, afficher le prix actuel vérifié seul et indiquer « Prix de référence non communiqué » ou « non vérifié » dans le tableau. En cas de hausse ou d’égalité, retirer l’argument de baisse. Un contrôle bloqué ne prouve aucune rupture.
- **Hors Amazon.** Utiliser les champs du modèle (`price`, `prix_origine` ou `originalPrice`, `discount`). Garder `productDisplay.title`, `.detail` et `.intro` sans tarif ni « Prix à vérifier » figés. Avec `priceReview`, renseigner la date réelle, la note et `confirmed` ou `pending`. Modifier `updated` ne valide jamais un prix.
- **Amazon.** Suivre [Ninja](../content/amazon-ninja-luxe-cafe-premier-es601eu-2026.mdx). Vérifier lien, ASIN, variante, vendeur et relevé. Garder `amazonAsin` hors du texte public. Pour toute création ou mise à jour Amazon, réserver les prix, prix de référence, remises, économies et coûts unitaires aux composants dynamiques synchronisés par ASIN. Ne figer aucun de ces montants ou pourcentages dans le texte, les tableaux, les titres, les boutons ou les métadonnées SEO. Retirer les anciens tarifs et les mentions de promotion périmées, puis vérifier le rendu après chargement. Pour une offre au prix automatique, retirer `amazonPriceOverride` et les champs de prix manuels. Préserver `amazonDisplay`, `amazonHeading`, `AmazonCardTitle` et un seul `AmazonLiveOffer`. Pour une offre simple compatible, utiliser `deal.kind: single`, `reference`, `basis` et `tip`. Respecter les exclusions, la fraîcheur et les règles de stock, y compris si le stock est inconnu.
- **Campagne Amazon.** Inventorier d’abord en lecture seule les anciennes offres individuelles actives à prix automatique. Exclure les offres mixtes, guides, sélections, comparatifs, archives et brouillons. Isoler liens non résolus, variantes différentes, hausses importantes et données manquantes. Aucune remontée ou archive sur la seule variation du prix.

## Liens et contrôle final

Écrire en français naturel, chaleureux et précis. Ne jamais inventer un test, un avis, une urgence, une pénurie, un meilleur prix ou un résultat SEO. Garder les consignes internes hors du site. Vraies photos JPG, PNG ou WebP, sans SVG comme photo produit. Décrire le visible dans `alt`, laisser `alt=""` en décoration.

Conserver les destinations réelles dans `affiliateUrl` ou le mapping prévu et garder les alias valides. Une destination distincte nécessite son propre alias. Réserver `supportAliases` aux liens secondaires vérifiés. Utiliser `/go/<alias-ou-slug>` en public. Contrôler redirection 302, fiche finale, suivi et `rel="nofollow sponsored noopener"`. Conserver « Lien affilié : Bons Plans Mania peut percevoir une commission sur les achats effectués via ce lien. »

Vérifier fiche et cartes sur téléphone et ordinateur — titres, SEO, photos, calculs, conditions, clavier, boutons et recommandations actives. Préserver les références historiques utiles identifiées. Indiquer à Nathalie les deux prix, les économies et leur emplacement ou la donnée manquante.
