# Denar – application mobile (React Native / Expo)

L'application utilise l'API du site (dossier `web`). Déploie d'abord le site sur Vercel (voir README à la racine).

1. Configure l'adresse du site avec `EXPO_PUBLIC_API_URL=https://denar.vercel.app` avant de lancer Expo
2. `npm install`
3. `npx expo install --fix`   (aligne les versions des paquets)
4. `npx expo start`, puis scanne le QR code avec l'application **Expo Go** sur ton téléphone

## Fonctions
- Clients : boutique par catégorie, recherche, fiche produit (couleur, nicotine, avis), panier, commande, compte, profil, mes commandes
- Admin : connecte-toi avec le compte admin, un onglet « Admin » apparaît (produits avec photos, commandes). Paiements et catégories : depuis le site.

## Publier sur les stores
`npm i -g eas-cli`, `eas login`, `eas build -p android` (Play Store, compte développeur ~25 $ une fois), `eas build -p ios` (App Store, compte Apple Developer ~99 $/an). Utilise une adresse HTTPS (Vercel le fait déjà).
