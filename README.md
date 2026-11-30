# Denar – boutique complète (React + React Native + Vercel)

```
web/      Site React + API + admin  (Next.js)  -> à déployer sur Vercel
mobile/   Application React Native (Expo)      -> utilise l'API du site
logo/     Logo (SVG)
```

Pile technique, la plus simple possible :
- **Next.js** : le site React et l'API dans un seul projet (aucun serveur séparé)
- **Neon Postgres** : la base de données (gratuite, branchée en un clic depuis Vercel)
- **Vercel Blob** : les photos des produits
- **Expo / React Native** : l'application mobile

Les tables et les catégories sont créées automatiquement au premier chargement du site : aucune commande de base de données à lancer.

## 1. Mettre le site en ligne sur Vercel (environ 10 minutes)

1. Crée un compte gratuit sur https://vercel.com et un dépôt vide sur https://github.com
2. Sur ton PC, envoie le projet sur GitHub (ou utilise le glisser-déposer de GitHub) :
   ```
   cd denar-vercel
   git init && git add . && git commit -m "Denar"
   git branch -M main
   git remote add origin https://github.com/TON-COMPTE/denar.git
   git push -u origin main
   ```
3. Sur Vercel : **Add New > Project**, choisis ton dépôt, et mets **Root Directory = `web`**. Ne clique pas encore sur Deploy.
4. Ouvre **Environment Variables** et ajoute :
   - `JWT_SECRET` : une longue phrase secrète aléatoire
   - `ADMIN_EMAIL` : ton email d'administrateur
   - `ADMIN_PASSWORD` : un mot de passe fort
5. Clique **Deploy** (le premier essai peut s'afficher sans base : c'est normal, on la branche juste après).
6. Dans le projet Vercel, onglet **Storage** :
   - **Create Database > Neon (Postgres)** > connecte-la au projet : `DATABASE_URL` est ajoutée toute seule
   - **Create > Blob** > connecte-le au projet : `BLOB_READ_WRITE_TOKEN` est ajouté tout seul
7. Onglet **Deployments > Redeploy** pour que le site prenne les nouvelles variables.
8. Ouvre ton site, clique sur **Compte**, connecte-toi avec `ADMIN_EMAIL` / `ADMIN_PASSWORD`, puis **Ouvrir le panneau admin** et ajoute tes produits.

Ton propre nom de domaine : Vercel > Settings > Domains.

## 2. Tester sur ton PC (facultatif)
```
cd web
npm install
```
Crée `web/.env.local` en copiant `.env.example` et en remplissant les valeurs (la `DATABASE_URL` se copie depuis Neon, via Vercel > Storage). Puis `npm run dev` et ouvre http://localhost:3000.

## 3. Application mobile
Voir `mobile/README.md` : mets l'adresse de ton site Vercel dans `App.js`, puis `npx expo start`.

## Comment ça marche
- Clients : catégories, recherche, fiche produit (couleurs, nicotine, avis), panier, commande, compte et profil
- Admin : produits (photos), commandes (statuts, stock remis si annulée), modes de paiement, catégories, suppression d'avis
- Paiements : à la livraison, virement, D17/Flouci (instructions affichées au client, tu vérifies le paiement toi-même). Un paiement par carte en ligne (Konnect) peut s'ajouter plus tard.

## À savoir
- Photos : 4 Mo maximum par envoi (limite de Vercel).
- Sécurité : mots de passe chiffrés, connexion par jeton (7 jours), droits admin vérifiés côté serveur, prix et stock recalculés côté serveur.
- Vente de produits à base de nicotine (puffs) : réglementée, vérifie les règles applicables en Tunisie.
