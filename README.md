# SEN AURA TECH — Frontend

Site et espaces connectés de SEN AURA TECH (services numériques, boutique multi-vendeurs, marketplace, Academy,
programme ambassadeurs, administration). Next.js 15, React 19, Tailwind CSS 4.

Ce dépôt contient **uniquement le frontend**. Le backend (serveur Rust) est un projet séparé : le contrat qu'il
respecte est décrit dans [`API_CONTRACT.md`](API_CONTRACT.md).

## Démarrer

```bash
npm install
cp .env.example .env.local   # facultatif : le vrai backend (Render) est utilisé par défaut
npm run dev                  # http://127.0.0.1:3000
```

Node.js 20 ou plus récent est requis (Node 24 recommandé).

## Branchement au backend

Le site parle toujours au vrai backend : il n'y a ni mode démo ni données simulées.

- **Production** : `NEXT_PUBLIC_API_URL=https://api.senauratech.com` (domaine du serveur Rust sur Render). Même site
  que `www.senauratech.com` : le cookie de session httpOnly (`SameSite=Lax`) est envoyé, et le backend voit la vraie
  adresse IP de chaque visiteur (limitation des requêtes et pare-feu par visiteur, pas pour tout le monde à la fois).
- **Développement et prévisualisations** (`NEXT_PUBLIC_API_URL` vide) : le navigateur appelle `/api/*` sur le site
  lui-même et Next relaie vers le serveur Rust (`next.config.ts`) : `API_BACKEND_URL`, par défaut
  `https://api-sat-rust.onrender.com` ; `API_BACKEND_URL=http://127.0.0.1:3001` pour un backend local.

Le contrat d'API est généré par `npm run contract` depuis `src/services/api/contract/` ; chaque route y indique ses
règles de validation (le serveur revalide toutes les saisies et n'utilise que des requêtes SQL paramétrées).

## Documentation

- [`ARCHITECTURE.md`](ARCHITECTURE.md) : organisation `app/`, `shared/`, `features/`, `services/`, règles de validation.
- [`RECETTE.md`](RECETTE.md) : liste de vérification, profil par profil.
- [`API_CONTRACT.md`](API_CONTRACT.md) : routes et données.

## Vérifier

```bash
npm run lint    # contrôle TypeScript
npm run build   # build de production
COMPTES_RECETTE=/chemin/comptes.json npm run test:conformite   # chaque lecture du contrat, sur le vrai backend
COMPTES_RECETTE=/chemin/comptes.json npm run test:recette      # parcours complets, sur le vrai backend
```

`COMPTES_RECETTE` : fichier JSON d'un compte de recette par rôle (`{ "ADMIN": { "phone", "pin", "id" }, … }`), gardé
hors du dépôt (PIN jamais publiés). Les parcours créent leurs propres données, nommées « Recette … ».

## Adresses des pages

Chaque page a sa propre adresse (`/services`, `/academy`, `/ambassadeurs`, `/equipe?id=cf-1`…), avec titre, description et
image d'aperçu pour le partage. La table unique est `src/shared/routes.ts` ; les métadonnées sont dans `src/app/router/seo.ts`.
Les anciens liens `/?tab=…` (QR codes imprimés) restent acceptés et sont redirigés vers la nouvelle adresse.

## Déploiement (Vercel)

Projet Next.js standard : la racine du dépôt est la racine du projet (`vercel.json` : `npm install` puis `npm run build`).
Variables d'environnement :
- `NEXT_PUBLIC_API_URL` : `https://api.senauratech.com` en production (jamais l'adresse `onrender.com` : autre site,
  le cookie de session ne serait pas envoyé) ; vide pour les prévisualisations (relais `/api`) ;
- `NEXT_PUBLIC_API_URL_<DOMAINE>` : un service par domaine, plus tard ;
- `API_BACKEND_URL` : cible du relais `/api/*` (Render par défaut).

Médias (côté backend, jamais dans le navigateur) : `CLOUDINARY_URL` (compte principal), `CLOUDINARY_URL_ACADEMY`
(photos, vidéos et PDF des formateurs) et `CLOUDINARY_URL_COMMERCE` (photos des vendeurs). Le frontend envoie seulement
le dossier ; le choix du compte est décrit dans `src/services/api/contract/media.ts` (`storageForFolder`).
