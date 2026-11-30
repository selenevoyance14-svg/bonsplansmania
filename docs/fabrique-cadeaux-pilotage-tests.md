# Rapport de tests — pilotage cadeaux

Validation locale du 30 novembre 2026, effectuée avant la demande de publication.

## Tests automatisés

Commande : `node --import tsx --test scripts/test-gift-*.ts`.

41 tests réussis : filtres cumulés, budgets stricts, références de prix, expiration, âge/destinataire, absence de produits ménagers par défaut, licences réelles, collections non vides, suggestions similaires, diversification, sujets d’articles groupés, délais marchands, ordonnancement des contrôles, maillage contextuel, exclusion des données personnelles des facettes, validation des imports statistiques, restauration et calcul des listes (dont 0,10 € + 0,20 € = 0,30 €).

TypeScript et ESLint ciblé : validés avant construction et après les contrôles visuels.

Worker de surveillance : `wrangler deploy --dry-run` réussi, bundle 21,01 Kio / 6,28 Kio gzip. Aucun déploiement réalisé et aucun cron ajouté.

## Limites de la validation

Les prix et stocks ne sont pas automatiquement certifiés par un statut HTTP. Les cadences de contrôle sont des cibles soumises à la capacité du moniteur existant. Aucune mesure de revenu futur ou promesse de gain n’est produite. Le suivi GA4 réel n’est pas activé sur le site de production pendant ces tests. Le nouvel écran de statistiques attend un export agrégé réel.

## Essais dans le navigateur

- Administration : filtre « Clarins » retourne trois pistes ; le bouton de copie confirme la copie du brief. Affichage vérifié sur ordinateur et à 390 × 844 px, sans débordement horizontal.
- Liste de test sur une origine locale distincte : création, ajout d’un produit à 14,95 €, sélection, achat saisi à 12,34 €, budget de 30 €. Totaux observés : 14,95 € choisis, 12,34 € dépensés, 17,66 € restants et 17,56 € d’écart avec la référence documentée de 29,90 €. Ces sommes sont des saisies de test, pas de nouvelles promotions.
- Rechargement : destinataire, produit choisi, montant payé et totaux conservés. Données de test ensuite retirées, sans toucher aux listes de production ou aux autres origines.
- Recherche fille de 16 ans sous 30 € : âge et budget reconnus, quatre idées compatibles dans cette version du catalogue.
- Page cadeaux : un seul H1, canonical permanente correcte, aucune image chargée cassée, aucun débordement à 390 px.
- Article Barbie → lien contextuel → Fabrique avec univers Jouets présélectionné, six idées dans le catalogue alors retenu.
- Export : le contrôle du téléchargement par l’outil navigateur a expiré ; le téléchargement et la réimportation du fichier ne sont pas déclarés validés de bout en bout. La sérialisation et la restauration sont couvertes par les tests automatisés.
- Aucun suivi réel de visiteurs ou envoi de liste personnelle pendant les essais.

## Performances et référencement

Les vitrines continuent de limiter les produits affichés ; le tableau ne rend que trente cartes puis charge la suite sur demande. La diversification ne reclasse qu’une fenêtre de dix-huit produits, avec texte pré-normalisé et sans API réseau supplémentaire. Les images existantes et le chargement différé sont conservés. Les mesures locales ne constituent pas un score Lighthouse ou une garantie de Core Web Vitals en production.

Le nouvel écran d’administration est noindex/nofollow/noarchive. Les pages cadeaux permanente et Noël conservent des canonicals distinctes ; les paramètres de présélection ne changent pas la canonical. Les liens marchands des vitrines conservent `/go/` et `rel="nofollow sponsored noopener"`.

Mesure indicative locale : diversification de 1 000 produits synthétiques pour une vitrine de six idées en 8 ms sur cet ordinateur. Ce test ne mesure pas la vitesse d’un téléphone réel.

Construction finale `next build --webpack` réussie : 8 210 pages statiques. Contrôle final de la vitrine surprise : six produits variés, routes `/go/` et attributs `nofollow sponsored noopener` conservés, aucun débordement horizontal. Ces contrôles ont précédé la demande de publication.
