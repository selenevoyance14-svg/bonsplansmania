# Publication des box beauté

La fiche MDX est la source de l’édition. Le comparateur lit les fiches publiées de la catégorie box-beaute. La préparation, les campagnes retirées et les archives restent hors des résultats. Les données de décembre 2026 déjà contrôlées restent dans box-editions.ts pour la transition. Leur validité prend fin le 31 décembre. Ne jamais prolonger cette date ou dupliquer ces entrées pour un nouveau mois.

## À remplir pendant la vérification de la fiche

Exemple de structure fictive à remplacer intégralement. Toujours mettre les dates entre guillemets. Ne passer de pending à verified qu’après contrôle réel.

```yaml
boxEdition:
  month: "2027-01"
  status: pending
  checked: "2027-01-02"
  source: "https://example.org/conditions"
  brand: "Marque de démonstration"
  name: "Édition de démonstration"
  audience: "Pour découvrir les soins"
  contents: "Contenu exact de la box"
  themes: ["Soins"]
  plans:
    - id: libre
      kind: flex
      months: 1
      interval: 1
      shipmentInterval: 1
      first: 1500
      next: 1900
      shipping: 0
      laterShipping: 0
      delivery: "Relais inclus"
      renewal: "Mensuelle jusqu’à résiliation"
      direct: false
```

- Utiliser le mois de l’édition, même en cas de publication anticipée. Préciser la date limite inclusive avec `until` si l’offre se termine plus tôt. Le premier terme entre fin de mois, until et endDate prime. Pour les autres coffrets, utiliser `catalogOnly: true` et le mois contrôlé. Revalider avant toute prolongation.
- Garder un identifiant par formule. Les montants sont en centimes. months couvre la durée minimale, premier prélèvement inclus. interval et shipmentInterval indiquent le nombre de mois entre paiements et entre colis. Pour un paiement d’avance, interval vaut la durée couverte. shipping et laterShipping sont les frais par premier envoi puis par envoi suivant, null si inconnus.
- Indiquer single pour un achat unique avec next à null et renewal à "Aucune", flex pour le mensuel résiliable, fixed pour une durée ferme. Ne pas déduire une formule d’un mot de la fiche. Pour suspendre une seule variante, lui attribuer status pending ou unavailable.
- La photo et son texte alternatif viennent de image et imageAlt. Surcharger ensemble photo et alt dans le bloc ou dans la formule si son visuel diffère. Pour neutraliser une image portant un autre prix, utiliser photo à null. Adapter contents, label, themes et reason par formule si nécessaire.
- direct vaut true uniquement si le lien vérifié est celui de la formule. Le lien principal utilise affiliateAlias ou le slug. Pour une destination différente, renseigner affiliateLinks dans la fiche et alias dans la formule. Seuls les alias présents avec la bonne URL dans le mapping généré sont activés. Aucun lien de suivi dans le bloc. La source est une page officielle publique.
- pick est une raison factuelle de mise en avant. favorite est réservé à un choix explicitement validé par Nathalie. Sans choix, les découvertes utilisent les premières fiches compatibles et leur public.
- La publication ordinaire régénère le fichier catalogue.json. Le navigateur le relit au chargement, au retour et à chaque minute active. En cas d’échec il masque les prix et réessaie. Une nouvelle publication qui modifie les formules réinitialise la comparaison avec un message. L’expiration calendaire ne nécessite aucune publication. Les informations découvertes chez un marchand après publication doivent être reportées dans la fiche lors de son contrôle.
