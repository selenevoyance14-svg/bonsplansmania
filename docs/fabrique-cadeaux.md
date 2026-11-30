# La Fabrique à Cadeaux

Deux pages complémentaires : `/idees-cadeaux` (permanente) et `/idees-cadeaux-noel-2026` (guide Noël conservé). Elles utilisent `GiftAssistant`, `gift-catalog` et `gift-engine`. Aucune API payante, aucun compte visiteur et aucune nouvelle dépendance.

## Alimentation et fiabilité

Le catalogue est construit à partir des MDX publiés lors de la compilation du site. Les nouvelles publications alimentent donc les deux pages sans double saisie. Les images et les destinations commerciales existantes sont conservées. Les articles archivés, non indexables, concours, candidatures et offres à abonnement ne sont pas recommandés.

La date d’un prix doit être identifiable dans une mention de relevé/vérification du corps de l’article. `updated` seul ne suffit pas. Les observations futures, sans date ou trop anciennes selon le marchand (24 h à 7 jours, voir `gift-freshness.ts`) sont exclues. Le navigateur applique aussi la date de fin et la fraîcheur à l’ouverture puis toutes les minutes : un ancien export statique ne réactive pas une offre vieillie.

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

## Pertinence et couverture du catalogue

Le moteur `gift-relevance.ts` distingue l’intérêt éditorial d’un cadeau de sa réduction. Les consommables du quotidien et certains équipements pratiques sont masqués dans les vitrines et collections générales. Une recherche explicite (lessive, aspirateur, imprimante, etc.) peut les retrouver ; elle conserve les contrôles de fraîcheur et de budget. Les prix et remises ne contribuent pas au score de pertinence par défaut.

Les métadonnées publiques des articles alimentent la détection des licences et passions. Les règles `GIFT_THEMES` sont partagées entre recherche, collections et rapport de couverture. Les mots relatifs au destinataire n’imposent pas une passion ; un public explicitement incompatible est écarté. Les suggestions similaires respectent l’âge et le budget, et ne répètent pas une même liste de produits.

Les contrôles datés de disponibilité sont reconnus séparément des observations de prix. Un contrôle de disponibilité plus récent ne remet pas en circulation un ancien montant : le prix demeure inconnu dans ce cas. Les articles collectifs et pages commerciales de collection ne sont pas assimilés à une référence produit individuelle.

`npm run audit:gifts` génère `reports/gift-coverage/coverage.md` et `coverage.json`. Le prébuild les actualise automatiquement. Le rapport suit les univers cibles même quand ils ne contiennent aucun produit : « Manquant » pour zéro, « À enrichir » pour un ou deux, « Couvert » à partir de trois. Ces seuils décrivent notre catalogue récent ; ils ne sont ni une mesure de demande ni une vérification des stocks marchands. Les collections publiques restent toujours non vides.


Le pilotage éditorial est accessible dans `/administration/cadeaux`. Voir [le fonctionnement et les limites](fabrique-cadeaux-pilotage.md) et [le rapport de tests](fabrique-cadeaux-pilotage-tests.md).
