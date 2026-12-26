# AvantageMax · France et Maroc

Comparateur de produits compacts et annuaire de tarifs étudiants. Les prix de détail servent à chiffrer des scénarios de revente. Ils ne constituent pas une promesse de reprise.

## Utilisation

Le site statique se trouve dans `public/`. Pour une utilisation locale, lancer `python3 -m http.server 8000 --directory public`, puis ouvrir http://localhost:8000. Aucune clé à configurer.

- Les deux prix d'une ligne renvoient à leurs sources. Vérifier la référence, l'état, les frais, le vendeur et le stock au panier.
- Le seuil d'achat correspond au prix de détail marocain converti, diminué de la décote, des frais, des droits simulés, des autres taxes et de la marge visée. Le seuil est arrondi au centime inférieur.
- La revente en France demande un devis séparé. Une estimation de reprise conditionnelle reste révocable.
- Les indices Google Trends comparent cinq requêtes au Maroc sur une même période. Ils ne mesurent ni un volume de ventes ni un délai de revente.
- Le catalogue étudiant résume les références archivées. Les conditions sont à confirmer auprès des organismes.
- Les frais par défaut sont des hypothèses modifiables. Chiffrer séparément douane, taxes, cotisations et retours avant toute opération commerciale.

## Données

Le site lit `public/market.json`, `public/avantages.json` et les observations de contrôle. Les données sources et les résultats des contrôles restent séparés pour conserver la traçabilité. Ne jamais déposer de clés, factures personnelles ou justificatifs dans ce dépôt public.

## Mise à jour

La veille quotidienne peut publier les fiches nouvelles ou contrôlées dans `public/veille.json` via le connecteur GitHub. Le site fusionne ce fichier avec les deux catalogues initiaux en conservant une fiche par identifiant. Le champ `checked` date la recherche globale, `seen` date la vérification d’une référence. Une piste à étudier passe dans les anciennes après 14 jours sans nouveau relevé ou à la fin de la promotion indiquée par `validUntil` (heure de Paris). Une offre déjà signalée garde son avertissement. La publication sur Render est automatique à chaque mise à jour de la branche principale.

- Conserver les entrées précédentes. Reprendre les champs de `market.json` pour chaque produit et de `avantages.json` pour les avantages. La propriété `resale` vaut null ou contient une estimation en euros et son URL. Ne jamais présenter un tarif de boutique comme une reprise.
- Marquer les entrées avec les valeurs « À étudier », « Ancien », « Rupture », « Variante » ou « Écarté ». Préférer une réserve explicite si une correspondance reste incertaine.
- Pour chaque prix, enregistrer l’URL publique HTTPS sans données de suivi, le domaine, la fraîcheur de l’indexation et le statut du stock. Consigner les frais de port français identifiés dans `shipping`. Signaler les frais inconnus dans la note.
- Le taux de change facultatif `rate` doit être accompagné de `rateUrl`. L'indice Google Trends du catalogue initial est un relevé historique.
- Aucune mise à jour du fichier ne doit impliquer la publication de données personnelles, l’utilisation d’un service facturé ou de clés privées.

Pour vérifier les données avant publication, lancer `python3 scripts/check.py`, `node --check public/app.js` et `node scripts/test.js`.


## Comparaison des droits de douane

Le simulateur reprend les 20 € de réserve initiale comme hypothèse de droits par article. La TVA et les autres taxes ont un champ distinct initialisé à 0 € faute de montant connu. Toute taxe applicable doit être renseignée, même pour la simulation sans droits. Le filtre d’objectif ignore les références à risque. Le tri reste disponible pour consulter toutes les fiches.

- Gain sans droits = prix de vente après décote converti en euros − achat français livré − autres frais − TVA et taxes saisies.
- Gain avec droits = gain sans droits − droits simulés.
- Les deux gains, les plafonds d’achat et les paramètres sont exportés en CSV.
- Les liens `?selection=new` et `?selection=freeGoal` ouvrent les nouvelles fiches et les pistes atteignant la cible sans droits.
