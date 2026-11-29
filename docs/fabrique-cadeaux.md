# La Fabrique à Cadeaux

Deux pages complémentaires : `/idees-cadeaux` (permanente) et `/idees-cadeaux-noel-2026` (guide Noël conservé). Elles utilisent `GiftAssistant`, `gift-catalog` et `gift-engine`. Aucune API payante, aucun compte visiteur et aucune nouvelle dépendance.

## Alimentation et fiabilité

Le catalogue est construit à partir des MDX publiés lors de la compilation du site. Les nouvelles publications alimentent donc les deux pages sans double saisie. Les images et les destinations commerciales existantes sont conservées. Les articles archivés, non indexables, concours, candidatures et offres à abonnement ne sont pas recommandés.

La date d’un prix doit être identifiable dans une mention de relevé/vérification du corps de l’article. `updated` seul ne suffit pas. Les observations futures, sans date ou vieilles de plus de 14 jours sont exclues. Le navigateur applique aussi la date de fin et la fraîcheur à l’ouverture puis toutes les minutes : un ancien export statique ne réactive pas une offre vieillie.

Un prix est une observation datée, jamais une garantie de stock ou de livraison. Les prix conditionnels (« dès », remboursement, abonnement) ne sont pas utilisés pour faire passer un article sous un plafond. Une référence de comparaison n’est retenue que lorsqu’un montant et une nature de référence figurent dans les données et le texte source ; aucun historique externe n’est inventé.

La classification est un moteur de règles sur les titres, tags et descriptions. Elle peut être affinée dans `gift-catalog.ts`. Les âges non identifiés ou contradictoires sont exclus des parcours enfants. Les occasions améliorent la pertinence sans interdire les cadeaux génériques. Les filtres marques et budget s’appliquent ensemble ; plusieurs goûts sont traités comme des alternatives.

## Liste personnelle

La clé locale `bpm-gift-list-v1` contient des destinataires et des idées. Les achats sont renseignés par le visiteur. Les prix estimés et les frais réellement payés sont distincts. Une absence de montant n’est pas présentée comme une dépense de zéro : un avertissement signale les totaux incomplets. Les offres disparues du catalogue restent dans la liste avec un avertissement de revérification.

L’export JSON permet une restauration par ajout sans écraser la liste existante. Une version inconnue, un fichier trop volumineux, des liens externes importés ou des champs invalides sont rejetés. Aucun prénom ni contenu de liste n’est envoyé à analytics ; les événements `gift_*` utilisent l’intégration `gtag` déjà présente, avec seulement les références produits, filtres généraux et actions.

## Vérifications

- `node --import tsx --test scripts/test-gift-engine.ts`
- `node --import tsx scripts/audit-gift-catalog.ts`
- `node_modules/.bin/tsc --noEmit --incremental false`
- ESLint ciblé et `next build --webpack`.
- Parcours navigateur : étapes, filtres cumulés, cas vide, tri, ajout/choix/achat, saisie de dépense, restauration après rechargement ; vérification mobile à 390 px et absence de débordement.

## Prévisualisation

La prévisualisation de cette livraison est locale, liée à `127.0.0.1`, sans publication sur Cloudflare et sans push. Les pages peuvent être consultées sur l’ordinateur qui exécute le serveur. Les redirections `/go/` y sont résolues depuis les mappings du projet, sans changement d’identifiant partenaire.

## Limites

La mise à jour du catalogue suit les publications du site ; elle ne constitue pas une surveillance de stock en temps réel. Les références sans prix récent sont proposées uniquement sans contrainte de budget. Les fonctions d’impression et d’export dépendent des autorisations du navigateur. La classification automatique reste prudente et les offres exclues peuvent revenir après une nouvelle vérification éditoriale.
