# AvantageMax · France et Maroc

Comparateur de produits compacts et annuaire de tarifs étudiants. Les prix de détail servent à chiffrer des scénarios de revente. Ils ne constituent pas une promesse de reprise.

## Utilisation

Le site statique se trouve dans `public/`. Pour une utilisation locale, lancer `python3 -m http.server 8000 --directory public`, puis ouvrir http://localhost:8000. Aucune clé à configurer.

- Les deux prix d'une ligne renvoient à leurs sources. Vérifier la référence, l'état, les frais, le vendeur et le stock au panier.
- Le seuil d'achat correspond au prix de détail marocain converti, diminué de la décote, des frais, de la réserve d'importation et de la marge visée. Le seuil est arrondi au centime inférieur.
- La revente en France demande un devis séparé. Une estimation de reprise conditionnelle reste révocable.
- Les indices Google Trends comparent cinq requêtes au Maroc sur une même période. Ils ne mesurent ni un volume de ventes ni un délai de revente.
- Le catalogue étudiant résume les références archivées. Les conditions sont à confirmer auprès des organismes.
- Les frais par défaut sont des hypothèses modifiables. Chiffrer séparément douane, taxes, cotisations et retours avant toute opération commerciale.

## Données

Le site lit `public/market.json`, `public/avantages.json` et les observations de contrôle. Les données sources et les résultats des contrôles restent séparés pour conserver la traçabilité. Ne jamais déposer de clés, factures personnelles ou justificatifs dans ce dépôt public.
