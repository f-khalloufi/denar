# Denar – boutique complète (React + React Native + Firebase + Vercel)

```
web/            Site React + API + admin  (Next.js)  -> à déployer sur Vercel
mobile/         Application React Native (Expo)      -> utilise l'API du site
logo/           Logo (SVG)
firestore.rules Règles Firestore : aucun accès direct, tout passe par l'API
```

Pile technique, la plus simple possible :
- **Next.js** : le site React et l'API dans un seul projet (aucun serveur séparé)
- **Firebase Firestore** : la base de données (gratuite pour démarrer, aucune table à créer)
- **Vercel Blob** : les photos des produits
- **Expo / React Native** : l'application mobile

Les catégories, les modes de paiement et le compte admin sont créés automatiquement au premier chargement du site.

## Langues : français, arabe, anglais

- Le visiteur choisit la langue dans l'en-tête (mémorisée dans son navigateur). À la première visite, le site prend la langue du navigateur, sinon le français.
- En arabe, tout le site passe de droite à gauche.
- Les textes du site sont dans `web/lib/i18n.js` (un bloc par langue).
- Pour les produits, l'admin peut remplir le nom et la description en arabe et en anglais (facultatif). Sinon, le texte français s'affiche.

## Avis et photos

- Les clients notent en cliquant sur 1 à 5 étoiles. La fiche produit affiche la moyenne et la répartition par nombre d'étoiles (cliquer sur une barre filtre les avis).
- Dans l'admin, chaque produit peut avoir jusqu'à 6 photos : ajout par clic ou glisser-déposer, ordre modifiable, choix de la photo principale, suppression.

## 1. Créer la base Firestore (5 minutes)

1. Va sur https://console.firebase.google.com > **Ajouter un projet** (nom : `denar`, Google Analytics inutile).
2. Menu **Build > Firestore Database > Créer une base de données**.
   - Édition **Standard**, emplacement proche (ex. `eur3` Europe), mode **Production**.
3. Onglet **Règles** : colle le contenu du fichier `firestore.rules` de ce dépôt, puis **Publier**.
   (Ces règles bloquent tout accès direct : seule l'API de ton site, avec sa clé privée, lit et écrit.)
4. **Paramètres du projet** (roue dentée) > onglet **Comptes de service** > **Générer une nouvelle clé privée**.
   Un fichier `.json` est téléchargé. **Garde-le secret** : ne le mets jamais sur GitHub.

## 2. Mettre le site en ligne sur Vercel

1. Sur https://vercel.com : **Add New > Project**, choisis le dépôt `denar`, **Root Directory = `web`**.
2. Ajoute ces variables d'environnement :

| Nom | Valeur |
|---|---|
| `FIREBASE_SERVICE_ACCOUNT` | **tout le contenu** du fichier `.json` de l'étape 1.4 (ouvre-le avec le Bloc-notes, copie tout, colle) |
| `JWT_SECRET` | une longue phrase secrète aléatoire (24 caractères minimum) |
| `ADMIN_EMAIL` | ton email d'administrateur |
| `ADMIN_PASSWORD` | un mot de passe fort |

3. Clique **Deploy**.
4. Onglet **Storage** du projet : **Create > Blob**, connecte-le au projet (`BLOB_READ_WRITE_TOKEN` s'ajoute tout seul).
5. Onglet **Deployments > Redeploy** pour que les nouvelles variables soient prises en compte.
6. Ouvre ton site, clique sur **Compte**, connecte-toi avec `ADMIN_EMAIL` / `ADMIN_PASSWORD`, puis **Ouvrir le panneau admin** et ajoute tes produits.

Chaque `git push` sur la branche `main` redéploie le site automatiquement.
Ton propre nom de domaine : Vercel > Settings > Domains.

## 3. Tester sur ton PC (localhost)
Le site local utilise la même base Firestore en ligne : il faut la clé `.json` de l'étape 1.4.

1. Installe Node.js (version LTS) : https://nodejs.org
2. Dans un terminal :
```
git clone https://github.com/f-khalloufi/denar
cd denar/web
npm install
```
3. Convertis la clé en une seule ligne (PowerShell) :
```
[Convert]::ToBase64String([IO.File]::ReadAllBytes("C:\chemin\vers\cle.json"))
```
4. Crée `web/.env.local` (copie de `.env.example`) :
```
FIREBASE_SERVICE_ACCOUNT=le_texte_base64_copié
JWT_SECRET=une-longue-phrase-secrete-de-24-caracteres-minimum
ADMIN_EMAIL=ton@email.com
ADMIN_PASSWORD=ton_mot_de_passe
BLOB_READ_WRITE_TOKEN=...   (facultatif : seulement pour envoyer des photos)
```
5. `npm run dev`, puis ouvre http://localhost:3000.

Application mobile en local : dans `mobile/App.js`, mets `const API = 'http://IP-DE-TON-PC:3000'` (IP via `ipconfig`, même Wi-Fi), puis `npx expo start`.

## 4. Application mobile
Voir `mobile/README.md` : mets l'adresse de ton site Vercel dans `App.js`, puis `npx expo start`.

## Comment ça marche
- Clients : catégories, recherche, fiche produit (couleurs, nicotine, avis), panier, commande, compte et profil
- Admin : produits (photos), commandes (statuts, stock remis si annulée), modes de paiement, catégories, suppression d'avis
- Paiements : à la livraison, virement, D17/Flouci (instructions affichées au client, tu vérifies le paiement toi-même). Un paiement par carte en ligne (Konnect) peut s'ajouter plus tard.

## Données dans Firestore
`users`, `emails` (unicité des emails), `categories`, `products`, `orders` (avec les lignes de commande), `reviews`, `payment_methods`, `meta` (compteurs : numéros 1, 2, 3…).
Tu peux les consulter et les modifier dans la console Firebase. Détail des champs : voir [MODELS.md](MODELS.md).

## À savoir
- Photos : 4 Mo maximum par envoi (limite de Vercel).
- Sécurité : mots de passe chiffrés, connexion par jeton (7 jours), droits admin vérifiés côté serveur, prix et stock recalculés côté serveur dans une transaction (pas de survente).
- Les quotas gratuits de Firestore suffisent pour démarrer. Pour une très grosse boutique, les statistiques admin (qui relisent les commandes) pourront être optimisées.
- Vente de produits à base de nicotine (puffs) : réglementée, vérifie les règles applicables en Tunisie.
