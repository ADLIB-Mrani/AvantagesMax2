# AvantageMax · France et Maroc

Comparateur de produits compacts et annuaire de tarifs étudiants. Les prix de détail servent à chiffrer des scénarios de revente. Ils ne constituent pas une promesse de reprise.

## Utilisation

Le site statique se trouve dans `public/`. Pour une utilisation locale, lancer `python3 -m http.server 8000 --directory public`, puis ouvrir http://localhost:8000. Aucune clé à configurer.

- Les sources et les prix de référence sont consultables dans la fiche. Vérifier la référence, l'état, les frais, le vendeur et le stock au panier.
- Le seuil d'achat correspond au prix de détail marocain converti, diminué de la décote, des frais, des droits simulés, des autres taxes et de la marge visée. Le seuil est arrondi au centime inférieur.
- En France, une annonce comparable après décote ou une reprise conditionnelle fournit une estimation. Un prix affiché, même sur une annonce marquée vendue, ne prouve pas le montant réellement payé.
- Les indices Google Trends comparent cinq requêtes au Maroc sur une même période. Ils ne mesurent ni un volume de ventes ni un délai de revente.
- Le catalogue étudiant résume les références archivées. Les conditions sont à confirmer auprès des organismes.
- Les frais par défaut sont des hypothèses modifiables. Chiffrer séparément douane, taxes, cotisations et retours avant toute opération commerciale.

## Données

Le site lit `public/market.json`, `public/avantages.json` et les observations de contrôle. Les données sources et les résultats des contrôles restent séparés pour conserver la traçabilité. Ne jamais déposer de clés, factures personnelles ou justificatifs dans ce dépôt public.

## Mise à jour

La veille quotidienne peut publier les fiches nouvelles ou contrôlées dans `public/veille.json` via le connecteur GitHub. Le site fusionne ce fichier avec les deux catalogues initiaux en conservant une fiche par identifiant. Le champ `checked` date la recherche globale, `seen` date la vérification d’une référence. Une piste à étudier est masquée après 14 jours sans nouveau relevé ou à la fin de la promotion indiquée par `validUntil` (heure de Paris). Une offre déjà signalée garde son avertissement. La publication sur Render est automatique à chaque mise à jour de la branche principale.

- Conserver les entrées précédentes. Reprendre les champs de `market.json` pour chaque produit et de `avantages.json` pour les avantages. La propriété `resale` vaut null ou contient une estimation en euros et son URL. Ne jamais présenter un tarif de boutique comme une reprise.
- Marquer les entrées avec les valeurs « À étudier », « Ancien », « Rupture », « Variante » ou « Écarté ». Préférer une réserve explicite si une correspondance reste incertaine.
- Pour chaque prix, enregistrer l’URL publique HTTPS sans données de suivi, le domaine, la fraîcheur de l’indexation et le statut du stock. Consigner les frais de port français identifiés dans `shipping`. Signaler les frais inconnus dans la note.
- Le taux de change facultatif `rate` doit être accompagné de `rateUrl`. L'indice Google Trends du catalogue initial est un relevé historique.
- Aucune mise à jour du fichier ne doit impliquer la publication de données personnelles, l’utilisation d’un service facturé ou de clés privées.

Pour vérifier les données avant publication, lancer `python3 scripts/check.py`, `node --check public/app.js` et `node scripts/test.js`.


## Comparaison des droits de douane

Le simulateur reprend les 20 € de réserve initiale comme hypothèse de droits par article. La TVA et les autres taxes ont un champ distinct initialisé à 0 € faute de montant connu. Toute taxe applicable doit être renseignée, même pour la simulation sans droits. Le filtre d’objectif ignore les références à risque. Le tri, la recherche et l’export ne peuvent pas réintroduire une fiche exclue.

- Gain sans droits = prix de vente après décote converti en euros − achat français livré − autres frais − TVA et taxes saisies.
- Gain avec droits = gain sans droits − droits simulés.
- Les deux gains, les plafonds d’achat et les paramètres sont exportés en CSV.
- Les liens `?selection=new` et `?selection=freeGoal` ouvrent les nouvelles fiches et les pistes atteignant la cible sans droits.

## Sélection par marché

La vue par défaut impose un gain positif après frais en France **et** au Maroc avec droits simulés. Les liens directs sont `?marche=both`, `?marche=fr`, `?marche=ma` et `?marche=free`. Ces trois dernières vues ne filtrent que sur la destination choisie. Une perte sur un autre marché reste visible à titre d’avertissement. Les compteurs suivent les filtres de recherche. « Objectif atteint » impose 20 € en France et 30 € au Maroc, séparément par marché et simultanément dans la vue commune. Les deux valeurs sont modifiables. Le lien historique `?selection=resale` ouvre la France.

En livraison, le total additionne `fr`, `shipping` et `buyerFee`. En retrait, il additionne `fr`, `pickupFee` et le trajet aller-retour saisi, en euros. Il doit rester dans le budget et sous le plafond de 400 € inclus. La valeur de marché française après décote est arrondie au centime inférieur. Le gain français déduit cet achat et les frais France. Les droits, les taxes d’importation et le taux de change n’interviennent que pour le Maroc. Le tri initial privilégie les retraits proches. Le tri par gain de la vue commune retient le plus faible des deux gains. L’achat cible prend le plafond le plus restrictif pour atteindre l’objectif.

## Consignes pour la veille

- Conserver les entrées de `public/veille.json` et les remplacer par identifiant après contrôle. Ne modifier ni les dates de prix non vérifiés ni celles des estimations françaises non vérifiées. Garder les alertes pour neutraliser les anciennes offres. Une annonce vendue ou réservée ne peut pas servir d’achat.
- Joindre `frMarket` avec `value` (prix affiché positif en euros avant décote), `url` (source publique HTTPS), `seen` (date du relevé), `note` (état, variante et limites) et éventuellement `validUntil`. Prendre une autre annonce comparable en France, jamais le prix d’achat majoré. Une reprise conditionnelle documentée va dans `resale` avec `value`, `url` et si possible `seen`. Elle ne subit pas de décote supplémentaire. En l’absence de repère fiable, ne rien inventer. Les vues France et commune excluent alors la fiche.
- Les champs facultatifs `buyerFee` (frais d’achat, hors port), `pickup` (ville de retrait, sans adresse précise) et `maLimit` (plafond prudent en DH inférieur ou égal au prix marocain) doivent être justifiés. La décote s’applique après ce plafond. Pour une annonce entre particuliers, vérifier l’état, la photo, la variante, les frais et la disponibilité. Utiliser une validité courte, deux jours de préférence, voire moins en cas de doute. Les délais ne garantissent pas la disponibilité.
- Réexaminer en priorité les annonces qui expirent et chercher de nouvelles références avec un gain positif dans les deux pays. Les gains sont calculés dans le navigateur, jamais stockés en dur. Une ligne masquée peut redevenir pertinente après un nouveau relevé ou un changement d’hypothèse.

## Annonces de Lyon et envois

- Accès rapide avec `?marche=fr&selection=goal`, `?marche=both&selection=all` et `?marche=both&selection=goal`. Ajouter `&zone=local` pour le rayon de 30 km autour de Lyon ou `&zone=livraison` pour les expéditions avec port connu. Le mode mixte privilégie le retrait. Le trajet est initialisé à 0 € et doit être complété. La cible inclut les frais. Le montant « Offre max. » est une estimation arrondie à l’euro inférieur, hors frais, au barème Leboncoin de la date du relevé.
- Pour chaque achat, contrôler la fiche individuelle puis définir `frSource.direct` à true. Ne jamais le faire pour un résultat de recherche. Pour Leboncoin, URL publique exacte `https://www.leboncoin.fr/ad/categorie/identifiant`, date `listed` au format AAAA-MM-JJ, au maximum 14 jours depuis le dépôt et deux jours de validité après contrôle. Ne jamais fabriquer de lien à partir d’un identifiant seul. Ne retenir aucune annonce pour pièces, vente en cours, réservation ou demande d’achat.
- `city` décrit la commune. Le retrait exige `pickup`, `distanceKm` numérique entre 0 et 30 (centres, à vol d’oiseau) et `pickupFee` numérique. En cas d’envoi confirmé, `delivery: true`, `shipping` et `buyerFee` numériques sont nécessaires, même en cas de retrait également disponible. Employer 0 pour une gratuité vérifiée. Le port est celui de l’option la moins chère annoncée. Ne jamais double-compter un total incluant déjà les frais.
- Mettre les limites courtes dans `caution` et les vérifications dans `note`. La photo d’un article ne prouve ni son état ni son authenticité. Les icônes SVG de la liste et du détail sont choisies localement selon le nom et la catégorie, sans hébergement des photos.
