# Maintenance et contrôles d’envoi

## Intervention technique

- Reproduire le défaut sur la page concernée. Vérifier la donnée source, sa validité et le rendu de la carte. Pour un défaut répété, chercher la cause commune. Préserver les modèles validés. Éviter les exceptions par URL. Demander l’accord de Nathalie avant d’étendre le périmètre.
- Tester le cas signalé et un cas qui doit rester inchangé. Pour les conditions commerciales, distinguer abonnement requis, option, livraison Prime, prix réservé, négation et newsletter. Si un prix manque, vérifier le relevé et son échéance sans contourner le contrôle.

## Classement, recherche et cockpit

- Classer par type, univers et marchand réel. Compléter `bon-plan` par les tags reconnus de l’univers et du marchand. Vérifier marque, modèle, enseigne, références chiffrées et présence dans les bonnes rubriques. Un reclassement seul conserve prix, dates et ordre.
- Centraliser les variantes dans `src/lib/search-dictionary.ts`. Tester les deux bornes du budget en centimes, les filtres avant pagination, les cartes partagées et le raccourci de la Fabrique à Cadeaux.
- Exclure archives et campagnes closes des listes actives, de la recherche et des alertes. Garder les URL historiques. Respecter l’archivage du site. Suivre en privé les dates manquantes, liens suspects et prochains contrôles.
- Garder statistiques et décisions éditoriales sous authentification serveur. Mesurer les recherches validées avec consentement, sans texte libre, IP ni coordonnées. Tester les alertes avec un transport simulé, sans message aux visiteurs.

## Publication

1. Vérifier l’accord explicite de Nathalie pour le périmètre convenu. Si elle demande une publication directe, ne pas imposer un aperçu supplémentaire. Créer une branche de prévisualisation seulement sur demande.
2. Intégrer le dernier `origin/main` sans écraser les autres sessions. Examiner les conflits et les différences. Si le résultat validé change, le signaler. N’inclure que les fichiers et lignes autorisés, même dans les fichiers générés.
3. Relancer les tests concernés et `npx tsx scripts/test-home-destinations.ts`. Pour les cartes, vérifier sur téléphone et ordinateur les titres, prix, destinations, suivi et rendu avec ou sans remise. Signaler les échecs et les contrôles impossibles.
4. Avant chaque push, rapprocher les demandes du lot et les points encore ouverts des fichiers réellement inclus dans les commits à envoyer. Vérifier aussi les fichiers non suivis, les autres copies de travail concernées, les fiches en `published: false` et les articles manquants. Distinguer les archives, anciens retraits volontaires et doublons déjà publiés. Signaler toute limite du contrôle.
5. Envoyer le bilan à Nathalie **avant** la commande Git. Indiquer le nombre de fiches prêtes sur le total demandé, puis nommer chaque omission ou brouillon en attente avec marchand, motif et solution proposée. Si rien ne manque, le dire explicitement. Si une omission reste à arbitrer, attendre sa décision avant de pousser un lot incomplet, sauf si elle a déjà autorisé cet envoi partiel. Pour la maintenance seule, signaler les points connus séparément sans toucher aux articles ni bloquer un envoi indépendant.
6. Un envoi à la fois sur `origin/main`, qui déclenche le déploiement. Vérifier le commit avec `git ls-remote --heads origin main` ou l’équivalent GitHub. Contrôler les pages publiques concernées, les prix et les redirections. Rapporter le commit, les URL et les changements. Distinguer envoi GitHub et mise en ligne confirmée.
