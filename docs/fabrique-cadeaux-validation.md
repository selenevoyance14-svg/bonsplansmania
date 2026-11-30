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

## Enrichissement de la découverte — 29 novembre 2026 (prévisualisation uniquement)

- Ajout d’une vitrine partagée entre les deux routes : photographies existantes, collections par budget strictement inférieur à 5/10/15/20/30/50 €, univers, toutes les marques identifiées, destinataires, âges et occasions.
- Les actions de découverte appliquent une modification partielle du profil ; elles conservent les autres critères et la liste familiale. Le bouton de rotation change les produits des vitrines sans modifier le questionnaire.
- « Tendance » désigne explicitement la fréquence des marques dans les articles du catalogue publiés au cours des 30 derniers jours. Ce n’est ni une mesure des ventes, ni une statistique de clics.
- Promotions classées par pourcentage d’économie documentée ; nouveautés classées par date de publication.
- Rotation saisonnière selon le mois ; exclusion existante des observations de plus de 14 jours conservée.
- Reconnaissance des marques élargie grâce au répertoire existant, ajout des calendriers de l’Avent disposant déjà d’un relevé récent. Aucun prix, remise, date de vérification ou lien marchand inventé ; aucun article remonté.
- Audit source : 309 idées, 236 prix connus, 103 marques identifiées plus « Autres marques », 309 images et alias présents. Dernier relevé daté du 29 novembre 2026.
- 13 tests automatisés réussis : moteur existant, budgets stricts, dates périmées et futures, classement et saisons. TypeScript et ESLint réussis.
- Prévisualisation navigateur : collections budgétaires, rotation, images, absence de débordement horizontal sur bureau ; contrôle visuel mobile de la vitrine saisonnière et des résultats.
- Les dates récentes proviennent des observations déjà présentes dans les articles. Ce contrôle ne constitue pas une nouvelle vérification individuelle de chacun des 309 stocks marchands. La tentative de contrôle du coffret Adopt Flower Mood via l’outil web n’a pas abouti ; sa date de relevé n’a pas été modifiée.

## Expérience shopping — 29 novembre 2026 (sans publication)

- Bannière composée de photos réelles du catalogue ; anciens emojis des collections remplacés par des photographies.
- Recherche locale par mots et règles explicites : marques présentes, catégories, produit, destinataire, âge et plafond budgétaire. Exemples cliquables ; critères reconnus affichés ; aucun service payant ni envoi de recherche à une API.
- Bibliothèque dynamique : 95 collections non vides dans le catalogue de prévisualisation, plafonnée à 100. Marques, univers, budgets, âges, licences, destinataires et passions. Filtres, recherche de collections, chargement progressif et accès aux produits de la collection choisie.
- Marques recherchables ; bouton de découverte aléatoire ; section dernière minute avec avertissement explicite sur l’absence de garantie de délai et nécessité de vérifier le retrait ou la livraison.
- Les outils existants de questionnaire, liste, budget, export/import et impression restent en place.
- 18 tests automatisés passent, dont les recherches combinées (marque + âge + budget strict), mots produit, absence de références inventées, collections non vides et suppression des observations périmées. TypeScript et ESLint passent.
- Le navigateur de contrôle a cessé de répondre lors de cette itération. Le contrôle interactif et visuel de cette nouvelle version reste à reprendre ; ne pas le présenter comme effectué.

## Pertinence, licences et visibilité — 30 novembre 2026 (prévisualisation)

- 30 tests automatisés : destinataire fille/garçon, âge, budget strict, cadeau versus gros équipement remisé, absence de préscolaire dans une recherche ado, licences et K-beauty, collections similaires dédupliquées et absence de collections vides ; les contrôles de liste et budget précédents restent verts.
- Catalogue : audit des images, redirections et références source exécuté. Les contrôles de disponibilité ne sont pas présentés comme de nouveaux prix.
- Collections supplémentaires : licences, passions, tranches d’âge, marque avec plafond budgétaire ; rapport de couverture partagé avec ces mêmes règles, exécuté au prébuild.
- Visibilité : accès dans la navigation principale, lien direct en barre mobile, lien dans le menu mobile et encart sur l’accueil.
- Contrôles navigateur effectués sur ordinateur et viewport 390 × 844 : recherche, photos, absence de débordement, bouton de surprise, menu mobile et lien d’accueil. Recherche ado resserrée après observation d’un jouet préscolaire trop haut dans les résultats.
- Une idée temporaire ajoutée pendant le contrôle a été supprimée. Le destinataire préexistant et son budget ont été conservés. La saisie automatisée d’un nouveau destinataire n’a pas abouti ; les tests unitaires de la liste restent passants.
- Aucune publication autorisée dans cette itération ; les deux routes cadeaux conservent un moteur partagé, leurs URL et leurs fonctionnalités existantes.
