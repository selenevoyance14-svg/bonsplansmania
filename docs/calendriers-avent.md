# Comparateur de calendriers de l’Avent

Une fiche MDX produit par vendeur est préférable pour le suivi du cockpit. Conserver la catégorie calendrier-avent, published, date, merchant, affiliateUrl, affiliateAlias éventuel et amazonAsin habituels. Ajouter ce bloc dans le frontmatter. Exemple fictif, ne pas publier.

```yaml
advent:
  year: 2027
  brand: "Marque"
  ref: "EAN-ou-référence-fabricant"
  variant: "standard-24"
  name: "Nom court"
  who: "Enfant"
  age: 6
  maxAge: 10
  world: "Jouets et constructions"
  cases: 24
  label: "Un petit défi de construction chaque matin"
  photo: "/images/articles/coffret-ferme.webp"
  open: "/images/articles/contenu.webp"
  hint: "Liste et formats vérifiés"
  offers:
    - id: "vendeur-standard"
      seller: "Vendeur"
      source: "https://example.org/produit"
      variantVerified: true
      price: 2500
      shipping: 490
      checked: "2027-10-10"
      until: "2027-10-14"
      state: "Disponible"
      terms: "Conditions vérifiées"
```

Utiliser le même millésime, la même marque, référence, variante et les mêmes âges documentés pour regrouper les vendeurs. Garder les mêmes données produit. Un id stable par offre, distinct pour chaque vendeur ou formule. Ne pas renseigner d’âge, de nombre de cases ou de photo fermée par déduction. Privilégier la photo du coffret fermé sur chaque carte. Si l’image principale de la fiche montre le bon coffret, utiliser `useCover: true` dans advent à la place de photo. Réserver open et hint aux surprises. Public parmi Enfant, Ado, Adulte et Autre destinataire. Univers et états dans src/lib/advent-season.ts. Exclure les bières, concours et comparatifs.

Chaque offre peut préciser alias et asin. Par défaut le lecteur reprend les champs de la fiche. Enregistrer toute autre destination dans le mapping habituel. Source est la fiche exacte avec ses paramètres de variante. Vérifier manuellement la destination, le vendeur et le millésime avant de confirmer variantVerified. Les redirections non reconnues ou non résolues doivent attendre. Amazon lit le service existant par ASIN. Ne pas fixer son prix dans le texte. Les autres prix et frais sont des centimes entiers. Omettre shipping si inconnu. Ne jamais confondre retrait et livraison gratuite.

Indiquer checked et until (dernier jour de validité du contrôle) entre guillemets. Distinguer saleEnd, codeEnd, freeEnd et planEnd, dates incluses à Paris. Renseigner plan dès qu’il y a souscription, y compris sans engagement. Exemple de forme pour trois mois obligatoires, price désignant le premier paiement et shipping son port.
```yaml
      planEnd: "2027-10-31"
      plan:
        months: 3
        next: 1900
        fees: 600
        renewal: "mensuelle après le troisième mois"
        cancel: "2027-10-25"
```
fees regroupe le port des échéances suivantes. Si une échéance, le renouvellement ou les frais restent incertains, laisser variantVerified à false. Un contrôle bloqué ne prouve aucune rupture.

La génération du mapping puis du site reconstruit le catalogue pour l’année demandée. Elle ne visite aucun marchand pour confirmer les prix. Revoir les échéances et le stock au cockpit, contrôle hors Amazon, filtre Calendriers de l’Avent. Le suivi existant fonctionne par fiche produit individuelle avec marchand et lien principal. Pour plusieurs vendeurs sur une même fiche, contrôler manuellement les alias secondaires ou créer une fiche chacun. Ne pas archiver automatiquement.

Chaque année créer une route dédiée utilisant season(année) et Guide, adapter titre, canonique, guides et année affichée. Conserver les anciennes routes. Lever le noindex seulement après validation et ajout de véritables offres. Aucun exemple dans le site exporté. La démonstration nécessite next dev sur 127.0.0.1, ADVENT_SAMPLE=yes et la fixture privée ../avent.json hors du dépôt. Tests locaux avec node --import tsx --test scripts/test-advent-season.ts scripts/test-box-plans.ts.
