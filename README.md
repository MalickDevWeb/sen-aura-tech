# SEN AURA TECH — Frontend

Site et espaces connectés de SEN AURA TECH (services numériques, boutique multi-vendeurs, marketplace, Academy,
programme ambassadeurs, administration). Next.js 15, React 19, Tailwind CSS 4.

Ce dépôt contient **uniquement le frontend**. Le backend (futur serveur Rust) est un projet séparé : le contrat qu'il
doit respecter est décrit dans [`API_CONTRACT.md`](API_CONTRACT.md).

## Démarrer

```bash
npm install
cp .env.example .env.local   # facultatif : le mode démo est actif par défaut
npm run dev                  # http://127.0.0.1:3000
```

Node.js 20 ou plus récent est requis (Node 24 recommandé).

## Mode démo et mode réel

| `NEXT_PUBLIC_API_MODE` | Effet |
| --- | --- |
| `mock` (défaut) | Aucun backend : un faux serveur tourne dans le navigateur, avec des données de démonstration et des comptes TEST pour chaque rôle (fenêtre de connexion → « Comptes de démonstration »). |
| `http` | Appels réels vers `/api/*` (en local, relayés vers `http://127.0.0.1:API_PORT`). |

Changer la variable demande de redémarrer `npm run dev`. Le contrat d'API est généré par `npm run contract`
depuis `src/services/api/contract/` ; chaque route y indique ses règles de validation (le serveur doit revalider
toutes les saisies et n'utiliser que des requêtes SQL paramétrées).

## Documentation

- [`ARCHITECTURE.md`](ARCHITECTURE.md) : organisation `app/`, `shared/`, `features/`, `services/`, règles de validation.
- [`RECETTE.md`](RECETTE.md) : liste de vérification, profil par profil.
- [`API_CONTRACT.md`](API_CONTRACT.md) : routes, données et comptes TEST.

## Vérifier

```bash
npm run lint    # contrôle TypeScript
npm run build   # build de production
```

## Déploiement (Vercel)

Projet Next.js standard : la racine du dépôt est la racine du projet (`vercel.json` : `npm install` puis `npm run build`).
Variables d'environnement : `NEXT_PUBLIC_API_MODE` (`mock` tant que le backend n'est pas en ligne).
