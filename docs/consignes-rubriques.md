# Rubriques spécialisées

Lire seulement la section concernée. Garder les modèles validés des fiches et cartes, y compris accueil, recherche et suggestions. Appliquer les [prix avant/après](../AGENTS.md#prix-avant-et-après) aux offres payantes.

## Box beauté

Suivre [le guide des box](box-beaute.md). Renseigner une fois `boxEdition` par fiche `box-beaute`. Conserver `box-beaute-<mois sans accent>-<année>-comparatif` pour le comparatif mensuel. La fiche remplace les données de transition, même en attente. Laisser les listes TypeScript intactes.

Contrôler édition, stock, photo, destination, premier paiement port compris, reconduction, engagement et dates. Un prix isolé ou une modification ne valide pas l’édition. Si l’achat à l’unité est possible, afficher son prix et distinguer l’abonnement facultatif. Coup de cœur sur accord uniquement. Employer `pending` si doute, `unavailable` ou `endDate` si fin anticipée. Ne pas supprimer ni archiver pour sortir du comparateur.

La publication ordinaire reconstruit le catalogue selon le mois de Paris et les échéances. Exécuter `node --require tsx/cjs scripts/test-box-plans.ts` et contrôler formules et alias dans `out/meilleures-box-beaute/catalogue.json`.

## Calendriers de l’Avent

Suivre [le guide des calendriers](calendriers-avent.md). Renseigner `advent` pour la bonne année, vérifier variante, vendeur, échéance et alias. Ne pas transférer prix ou stock entre éditions. Préserver surprises, historique et prix Amazon synchronisés. Faire valider les aperçus locaux.

## Tests gratuits et concours

Préserver liens officiels et suivi. Employer une vraie photo et un titre court. Vérifier les conditions, sans déduire une gratuité ni garantir une sélection. Filtrer avant pagination, éviter les doublons, masquer les sections vides. Ne pas copier le rang des pilotes.

- **Tests.** Suivre `src/lib/test-campaign.ts` et `test-campaigns.json`. Dans `campaign`, remplir marque (`b`), plateforme (`p`), nom (`n`), engagements (`t`), places (`q`), participation (`r`), essai (`w`), univers (`u`) et conditions (`c`), indices à partir de zéro. Distinguer publication, sélection, essai et clôture. Seule la clôture vérifiée dans `endDate` déclenche la fin automatique à Paris. Sinon, suivi au cockpit.
- **Rendu.** Carte crème et blanche « Découvrir le test → ». Fiche avec photo à gauche, résumé et « Je souhaite candidater → » à droite, empilés sur mobile. Aucun prix de vente ou port générique. Vérifier compteurs, recherche, réinitialisation et filtres (univers, engagements, achat, plateforme, date, places). À la clôture, garder la fiche, afficher « Candidatures terminées », neutraliser les candidatures et proposer des tests ouverts.
- **Concours.** Renseigner `contest` selon `src/lib/contests.ts`. Vérifier organisateur, lots, gagnants, justificatifs et fréquence. Distinguer cadeau, coupon, valeur unitaire en `cents` et dotation totale. Respecter les indices `modes` et `gifts`. Mode 1 si achat obligatoire. Mode 8 et `replay: true` seulement pour un rejeu quotidien confirmé. En cas de doute, désactiver le rejeu.
- **Fin du jeu.** Distinguer tirage et clôture. Respecter le fuseau du règlement et enregistrer l’heure connue dans `endDate` en ISO avec décalage. Garder règlement et contenu, retirer le bouton et suggérer des jeux ouverts. Favoris et suivi locaux, volontaires et sans inscription. Tester persistance, rejeu et échéances. Séparer les rappels du cockpit.

## Codes promo

Conserver `PromoBoard` et alimenter `code-promo-offers` ou `codes-permanents-data`. Préserver identifiants, destinations et alias. Dans `details`, préciser catégorie, logo local officiel autorisé, restrictions et attributs vérifiés. Dater les contrôles réels. Réserver `tested` à un panier testé et `merchant` à une communication identifiée.

Heure ISO avec décalage ou dernier jour inclus à Paris. `minimum` en centimes, zéro uniquement si absence de seuil confirmée. `percent` ou `euros` (centimes) uniquement pour une remise certaine sur le sous-total éligible. Ne pas promettre de cumul. Tester panier, filtres, trois positions, dates, consentement et redirections. Traiter les codes séparément des articles, archives et lots. Aucune remontée automatique sur signalement.
