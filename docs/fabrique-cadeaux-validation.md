# Vérification de la prévisualisation — 29 novembre 2026

- Catalogue : 296 offres, dont 224 avec prix exploitable, 75 marques normalisées. Dernier relevé identifié : 29 novembre 2026.
- Images et alias commerciaux : vérifiés pour les 296 entrées. Aucune destination affiliée brute transmise aux cartes de l’assistant.
- TypeScript : passe.
- ESLint ciblé : passe sans avertissement.
- Tests automatisés du moteur : 8 scénarios passent (prix conditionnels, fraîcheur/fin, filtres combinés, âge, tris/remises, import corrompu, restauration/doublons et totaux multi-personnes).
- Compilation de production : passe. Les deux pages conservent un H1 et leur propre canonical.
- Audit statique : aucun lien interne cassé ; trois H1 manquants et treize titres dupliqués préexistants hors des pages cadeaux.
- Navigateur : parcours complet, goûts/budget, filtre LEGO avec budget de 1 € sans résultat, tri par prix, budget >100 €, enfant de 4 ans, ajout/choix/achat et dépense réelle.
- Persistance : une liste avec 30 € de budget et 12,60 € dépensés restitue 17,40 € restants après rechargement. Les deux pages retrouvent la même sauvegarde locale.
- Export : fichier JSON effectivement téléchargé et relu par le validateur ; destinataire et montant dépensé conservés. Les données de test de la liste ont ensuite été retirées depuis l’interface.
- Mobile : contrôle à 390 × 844 ; largeur du document égale à la largeur de l’écran, sans image cassée dans la vue testée.
- Impression : styles dédiés à la liste compilés ; aucun envoi vers une imprimante physique.

Prévisualisation locale uniquement : http://127.0.0.1:3107/idees-cadeaux et http://127.0.0.1:3107/idees-cadeaux-noel-2026. Aucun push ni déploiement de production pour cet assistant.
