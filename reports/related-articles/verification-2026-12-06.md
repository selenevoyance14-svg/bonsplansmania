# Cartes associées — vérification locale du 6 décembre 2026

Aucune publication et aucun archivage réel effectués.

## Comportement

Le bloc existant « À lire aussi » conserve les cartes initiales encore publiées et actives. Une carte archivée, archiveOnly ou terminée est remplacée par une fiche active de la même catégorie et du même thème ; la marque commune est prioritaire parmi les candidats pertinents. Les doublons sont exclus, y compris avec « Produits similaires ». Sans alternative pertinente, la carte disparaît sans remplissage arbitraire.

L’archivage administratif met le catalogue public des métadonnées à jour dans le même commit que les fiches modifiées. L’API vérifie le dernier commit main, sans cache des statuts ; seuls les catalogues de commits immuables sont réutilisés. Le navigateur vérifie au chargement et au retour sur la page. Aucun changement de l’article qui recommande n’est nécessaire. En cas d’indisponibilité de la vérification, aucune ancienne carte n’est réaffichée par défaut.

## Exemple observé dans le navigateur

Page locale : `/article/bon-plan-gillette-labs-rasoir-barre-exfoliante-34-90-euros-amazon-2026`.

Archivage simulé uniquement dans le catalogue de test de :
`bon-plan-gillette-labs-body-intimate-rasoir-3-cartouches-noir-17-euros`.

Au rechargement, remplacement par :
`bon-plan-amazon-king-c-gillette-coffret-barbe-1990-euros-aout-2026`.

Les deux autres cartes (Braun AIO7545 et Gillette Body + Intimate tondeuse i5) restent inchangées. Aucun MDX n’a été modifié pour cette simulation. À 390 px : largeur de page et largeur de défilement égales à 390 px ; présentation des cartes contrôlée par capture.

## Contrôles

- `node --import tsx scripts/test-related-articles.mts` : conservation, remplacement, restauration, marque/thème/type, doublons, date inclusive en heure de Paris, changement du catalogue sans modification de la source, absence de repli périmé.
- TypeScript et ESLint ciblé.
- Compilation Cloudflare Pages Functions avec Wrangler.
- Génération du catalogue sur une copie propre de main, hors brouillons locaux.
- Les URL, la page Archives et les liens du corps des articles ne sont pas modifiés par cette fonctionnalité.
