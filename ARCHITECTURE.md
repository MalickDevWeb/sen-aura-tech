# Architecture du frontend SEN AURA TECH

Next.js 15 · React 19 · Tailwind v4. Le frontend est **autonome** : il ne partage aucun fichier avec le backend
(qui sera réécrit en Rust). Il ne communique avec lui que par HTTP (`/api/*`).

Le routeur Next (`frontend/app/`) ne contient que la coquille : `app/page.tsx` affiche `@/app/App`,
qui choisit la vue selon l'onglet (`?tab=...`).

## Arborescence (`src/`)

```
src/
├── app/                 Racine de l'application (composition)
│   ├── App.tsx          choix de la vue, modales globales, session, maintenance
│   ├── providers/       SmoothScrollProvider…
│   └── router/          tabs.ts : PUBLIC_TABS, tabFromUrl (URL ↔ onglet)
├── shared/              Briques sans métier, réutilisées partout
│   ├── ui/              Button, Card, Form, Badge, Data, DataTable, Chart, Notice, Navigation, Page (index.ts)
│   ├── overlays/        Dialog, Drawer, ConfirmDialog
│   ├── layouts/         public/ (PublicLayout, SiteHeader, SiteFooter, SatLogo, site-nav)
│   │                    dashboard/ (DashboardLayout, PrivateLayout, PrivateShellContext)
│   ├── components/      AppErrorBoundary, NotFoundPage, MaintenancePage, CelebrationOverlay, CustomDialog,
│   │                    ActionConfirmModal, CloudinaryDropzone, PublishingProcessModal, SocialCommunityPills,
│   │                    forms/, catalog/ (Marketplace + Boutique), workspace/ (briques des espaces connectés)
│   ├── hooks/           useStableHandler, useCartCount, swr-cache
│   ├── state/           store (session, panier), event-bus, SiteNavContext (useSiteNav)
│   └── utils/           format, phoneValidator, validationSchemas
├── features/            Un dossier par métier : pages/ components/ hooks/ … + index.ts
│   ├── home  about  contact  services  quotes
│   ├── marketplace  shop  academy  weekly-apps  partners  community
│   ├── ambassadors      public/ application/ portal/ admin/
│   ├── auth  ai-assistant  documents
│   └── account  client  provider  seller  trainer  admin
├── services/            Tout ce qui sort du navigateur
│   ├── api/             couche API unique (voir ci-dessous et API_CONTRACT.md)
│   │   ├── config.ts        API_MODE ("mock" par défaut | "http") ← NEXT_PUBLIC_API_MODE
│   │   ├── transport/       request() → { ok, status, data, error } ; http.ts (fetch + jeton en mémoire + cookie) ;
│   │   │                    mock/ (faux serveur : db, seed, session, router, handlers/, comptes TEST) ; authFetch (compat.)
│   │   ├── contract/        types.ts (DTO), endpoints.ts (registre des routes), media.ts (règles d'upload)
│   │   ├── endpoints/       fonctions typées par domaine : auth, profiles, config (+ health), catalog, uploads
│   │   └── http.ts, apiJson.ts, contracts.ts, cloudinary.ts   (chemins historiques conservés)
│   ├── documents/       pdfGenerator, numberToFrenchWords, invoiceContext
│   └── notifications/   liens WhatsApp
├── config/              system-config, constants, profilesConfig
├── styles/              tokens.css, light-bridge.css, theme-dark.css
└── assets/
```

## Règles

1. **Un composant = une implémentation.** Pas de copie : si deux endroits en ont besoin, on le réutilise.
2. **shared/ ne connaît pas les métiers.** `shared/`, `services/` et `config/` n'importent jamais `features/` ni `app/`.
3. **Un feature n'est utilisé que par son `index.ts`** (son API publique) :
   `import { QuoteModal } from "@/features/quotes"` — jamais `@/features/quotes/components/...`.
   Seule exception : le shell de l'application importe directement `CartDrawer` (`app/App/GlobalOverlays.tsx`) et
   `MaintenanceControlPanel` (`app/App/App.tsx`)
   pour ne pas faire entrer les pages chargées à la demande (Boutique, Administration) dans le bundle initial.
4. **Pas de dépendance circulaire entre features.** Si deux features partagent un composant, il descend dans `shared/`.
   Sens actuel : `account → client, provider, seller, trainer, admin, documents, ambassadors` ;
   `client → academy, auth` ; `admin → auth, ambassadors` ; `partners → community`.
5. **Imports** : alias `@/` (= `src/`) entre dossiers ; chemin relatif court seulement à l'intérieur d'un même feature
   (ou d'un même sous-dossier de `shared/` / `services/`).
6. **`services/api` est le seul endroit qui parle au backend.** Les features appellent `@/services/api/endpoints/<domaine>`
   (fonctions typées qui passent par `request()`), jamais `fetch`. Types : `services/api/contract/types.ts` ; routes :
   `services/api/contract/endpoints.ts` → `API_CONTRACT.md` (`npm run contract`). En mode démo (`NEXT_PUBLIC_API_MODE=mock`,
   défaut) le faux serveur `transport/mock` répond à la place du backend. *Migration en cours : les appels `authFetch`
   restants (marqués « todo » dans endpoints.ts) passent par la cale de compatibilité, qui les envoie au faux serveur en mode démo.*
7. **Couleurs : tokens uniquement** (`navy-*`, `gold-*`, `ink-*`, `surface`, `line`, `fg`, `on-strong`, `success-*`…).
   Pas de `slate-*`, `amber-*`, ni `text-white` (utiliser `text-on-strong`). Le mode sombre en dépend.

## Ports et adaptateurs (dépendances externes)

Les écrans décrivent **ce qu'ils veulent** ; un adaptateur décide **comment**. Changer de prestataire = changer un adaptateur,
sans toucher aux écrans.

| Port | Point d'entrée | Adaptateur actuel | Demain |
|---|---|---|---|
| Paiement (`PaymentGateway`) | `@/services/payments` : `initiateServerPayment()`, `followPaymentStart()`, `PaymentStep` (`@/shared/components/payment`), `paymentLabel()` | Serveur (`/api/v1/paiements`) : mode MANUEL (numéro marchand + WhatsApp, confirmation par l'admin) | Mode AUTOMATIQUE Wave / Orange Money choisi dans Admin → Paiements → Moyens de paiement (clés API dans l'environnement du backend, aucune variable côté navigateur) |
| Notification (`Notifier`) | `@/services/notifications` : `getNotifier().send()`, messages dans `messages/*` | e-mail par l'API, WhatsApp en lien manuel | envoi serveur (WhatsApp Business, SMS) via `setNotifier()` |
| Contact externe | `@/services/notifications` : `whatsappLink()`, `supportWhatsAppLink()`, `openExternal()` | numéro pris dans la configuration (`contacts`) | — |
| Stockage navigateur | `@/shared/storage` : `appStorage.local` / `appStorage.session` (`getJSON`, `setJSON`, `take`) | localStorage / sessionStorage, sans erreur en SSR | stockage natif mobile, mémoire en test (`setStorageAdapter`) |

Règles contrôlées par `npm run check:arch` (avertissements pendant la migration, bloquantes avec `npm run check:arch:strict`) :

- **R6** — `wa.me` et `window.open` seulement dans `services/notifications`.
- **R7** — `localStorage` / `sessionStorage` seulement via `@/shared/storage` (exceptions : `shared/state`, `services/api`,
  `config/system-config`, qui sont des couches techniques).
- **R8** — `services/notifications/whatsappHelper.ts` est une cale obsolète : ne plus l'importer.

Un texte envoyé au client (WhatsApp, e-mail) s'écrit dans `services/notifications/messages/`, jamais dans un composant.
Aucun code PIN ni secret n'est généré dans le navigateur : c'est le serveur qui les crée.

## Contrat de la coque et registre des modules (préparation des micro-frontends)

Un module (`features/<metier>`) ne connaît de l'application que le **contrat de la coque** `@/shared/shell` :

- **Session** : `useSession()` (connexion, utilisateur, rôle, « Voir comme », lecture seule ; re-rendu automatique),
  `getSession()` hors React, `sessionActions` (connexion, déconnexion, changement d'espace, `refresh()`).
- **Panier** : `useCart()` (articles, nombre, total), `cartActions` (`add`, `remove`, `clear`).
- **Événements typés** : `emit("ORDER_COMPLETED", …)`, `on(…)`, `useAppEvent(…)` (désabonnement automatique).
  La liste et le contenu de chaque événement sont dans `shared/shell/events.ts`.
- **Actions du site** : `useSiteNav()` (devise, devis, panier, connexion, navigation).
- **Registre** : chaque module déclare dans `features/<metier>/module.ts` ses pages publiques (onglet, chemin,
  chargement à la demande, habillage), son espace connecté par rôle (menu + écran), son interrupteur du Pilotage et
  son contexte d'API, avec `defineModule()`. La coque lit le registre (`createModuleRegistry`), qui refuse les
  doublons (onglet, chemin, rôle).

Règles (avertissements pendant la migration, bloquantes avec `npm run check:arch:strict`) :

- **R9** — un module n'importe pas un autre module : il passe par le registre ou par le contrat de la coque.
- **R10** — un module n'importe ni `@/shared/state/store` ni `@/shared/state/event-bus`.

**Sortir un module** (le jour où une équipe ou un rythme de mise en ligne l'exige) : déplacer `features/<metier>` dans
sa propre application Next.js servie sous son chemin (Multi-Zones), qui fournit le même contrat `@/shared/shell` ;
`shared/ui`, `services/api` (contrat + client), `domains/` et les ports deviennent des paquets partagés.
Le reste du site ne change pas. Tests : `npm run test:shell`.

## Où ajouter quoi

- **Nouvelle page publique** : `features/<metier>/pages/MaPage.tsx`, exportée dans `features/<metier>/index.ts`,
  puis ajout de l'onglet dans `app/router/tabs.ts` (`PUBLIC_TABS`), d'un `lazy(() => import("@/features/<metier>"))`
  dans `app/App/lazyPages.ts` et, si besoin, d'un lien dans `shared/layouts/public/site-nav.ts`.
- **Nouveau métier** : `features/<metier>/` avec `pages/`, `components/`, `hooks/` et un `index.ts`.
- **Nouvelle popup** : la fenêtre se construit avec `Dialog` / `Drawer` / `ConfirmDialog` de `shared/overlays`.
  Popup d'un seul métier → `features/<metier>/components/` ; utilisée par plusieurs → `shared/components/`.
- **Nouveau composant visuel générique** : `shared/ui/` (et l'exporter dans `shared/ui/index.ts`).
- **Nouvel appel au backend** : 1) l'entrée dans `services/api/contract/endpoints.ts` (méthode, chemin, accès, requête,
  réponse, erreurs) ; 2) le handler simulé dans `services/api/transport/mock/handlers/<domaine>.ts` (enregistré dans
  `mock/index.ts`) avec les mêmes règles (propriétaire, rôle, 401/403/404/409) ; 3) la fonction typée dans
  `services/api/endpoints/<domaine>.ts` (via `request()`) ; 4) `npm run contract`.
- **Nouvel onglet d'un espace connecté** : `features/<role>/components/tabs/`, menu dans `features/account/config/menus.ts`.

## Validation des formulaires (obligatoire)
- Toutes les saisies passent par `@/shared/validation` (briques zod : `shortText`, `longText`, `personName`, `email`, `phoneSN`, `pin`,
  `amountFCFA`, `httpsUrl`, `oneOf`, `code`, `fileRule`… ; helpers `validate()` et `useValidatedForm()`).
- Un schéma par formulaire, déclaré dans `services/api/contract/domains/<domaine>.ts`, utilisé **par le formulaire et par le serveur**
  (le faux serveur du mode démo revalide avec le même schéma → 400 + `fieldErrors`).
- Les briques refusent : balises HTML / scripts, séquences d'injection SQL dans les champs courts, caractères de contrôle ; elles bornent
  les longueurs et normalisent (espaces, téléphone `+221 …`, e-mail en minuscules).
- La validation navigateur ne suffit jamais : le backend (Rust) revalide chaque requête et n'utilise que des requêtes SQL paramétrées.
- Interdits : `dangerouslySetInnerHTML` avec une saisie, concaténer une saisie dans une URL sans `encodeURIComponent`.

## Domaines métier (DDD léger) et préparation des microservices

Le frontend est découpé selon les **domaines métier** du backend futur : chaque domaine pourra devenir un microservice
indépendant (sa base, ses règles, son déploiement) sans réécrire les écrans.

### Carte des domaines

| Domaine (`contexts.ts`) | Futur service | Features frontend | Règles métier (`src/domains/<domaine>/`) |
| --- | --- | --- | --- |
| `commerce` | commerce-service | shop, seller | statuts de commande, commande multi-vendeurs (lignes et sous-total par vendeur), panier, stock |
| `prestations` | services-service | provider, marketplace, client (réservations) | étapes d'une mission, statuts de réservation, portefeuille et retrait plafonné |
| `academy` | academy-service | academy, trainer | inscription (gratuite / en attente / payée), certificat à 100 %, part formateur |
| `devis` | quotes-service | quotes | cycle d'un devis (en attente → proposition → accepté / refusé), expiration |
| `ambassadeurs` | ambassadors-service | ambassadors | statuts des prospects (signé / payé réservés à l'admin), commissions, solde, matricule |
| `partenaires` | partners-service | partners | — (peu de règles) |
| `identite` | identity-service | auth, account | rôles, profils, PIN, « Voir comme » |
| `support` | support-service | documents, ai-assistant, community | — (technique) |
| `contenu` | content-service | admin/settings, home, about, contact… | — (configuration) |

`features/admin` n'est pas un domaine : c'est un **back-office** qui appelle les règles des autres domaines (jamais de copie).

### Couches d'un domaine riche

```
src/domains/<domaine>/     RÈGLES MÉTIER PURES : types, cycle de vie des statuts, calculs (FCFA), vérifications
                           sans React, réseau ni stockage — utilisées par les écrans ET par le faux serveur
src/features/<feature>/    interface du domaine
├── hooks/                 cas d'usage (« application ») : vérifient la règle du domaine puis appellent services/api/endpoints
├── components/ pages/     affichage uniquement, sans règle métier
└── index.ts               API publique
src/services/api/          infrastructure : contrat, endpoints typés, transport (http ou faux serveur)
```

- `src/domains/` est séparé de `features/` parce que le faux serveur (`services/`) doit appliquer les mêmes règles et
  n'a pas le droit d'importer `features/` (règle R1). Chaque dossier de `src/domains/` deviendra le cœur d'un microservice.
- Le noyau commun (`src/shared/domain/`) fournit les briques pures : montants FCFA (`fcfa`, `shareOf`, `availableBalance`,
  `withdrawalError`, `splitVat`) et `defineLifecycle` (machine à états des statuts).
- Une règle est écrite **une seule fois** : l'écran l'utilise pour n'afficher que les actions permises, le faux serveur
  (`transport/mock/handlers/<domaine>.ts`) pour refuser le reste. Le service Rust la reprend telle quelle.
- `npm run check:arch` vérifie les frontières : R1 (shared/services/config ne connaissent pas les features),
  R2 (un feature ne s'utilise que par son index.ts), R3 (une règle métier reste pure),
  R4 (un domaine ne dépend pas d'un autre domaine).

### Règles qui rendent la migration en microservices simple

1. **Une route = un domaine** (`src/services/api/contexts.ts`, colonne « Domaine » d'`API_CONTRACT.md`). Toute nouvelle route
   doit avoir un préfixe répertorié — `npm run contract` signale les routes sans domaine.
2. **Une adresse par service** : en mode `http`, `NEXT_PUBLIC_API_URL_<DOMAINE>` (ex. `NEXT_PUBLIC_API_URL_COMMERCE=https://commerce.senauratech.com`)
   envoie les appels de ce domaine vers son service ; sinon `NEXT_PUBLIC_API_URL`, sinon la même origine (passerelle).
   Aucun changement dans les écrans.
3. **Pas de lecture croisée** : un domaine ne lit pas les données d'un autre. Il garde l'identifiant et une **copie figée**
   de ce qu'il affiche (ex. une commande garde `vendorName` et le prix au moment de l'achat).
4. **Un jeton pour tous** : la session est émise par `identite` ; chaque service vérifie le jeton (`sub`, `role`, `readOnly`).
5. **Événements nommés par domaine** (`commerce.order.placed`, `academy.enrollment.paid`…) : l'event-bus du navigateur
   préfigure le bus de messages entre services.
6. **Pas d'agrégation cachée** : un écran qui montre plusieurs domaines (tableau de bord client) appelle chaque domaine.
   `/api/client/*` est une route d'agrégation (« BFF ») : à remplacer à terme par les routes de chaque domaine.

### Plan de mise en œuvre (sans rien casser)

1. ✅ Carte des domaines, adresse par service, noyau `shared/domain`, contrôle `check:arch`.
2. ✅ Domaine pilote **commerce** : `src/domains/commerce/` (cycle de commande, commande multi-vendeurs, panier) utilisé par
   l'écran vendeur, l'admin et le faux serveur.
3. ✅ **prestations**, **ambassadeurs**, **academy** et **devis** : règles écrites dans `src/domains/` et appliquées par le
   faux serveur. Vérifications : `npm run test:domains` (règles pures) et `npm run test:api` (règles appliquées par l'API simulée).
4. 🔄 Découper `shared/state/store.ts` par domaine, sans changer son interface : déjà sortis `shared/state/view-as.ts`
   (session « Voir comme ») et les règles du panier (`domains/commerce`). Reste : session / profils, devis.

Aujourd'hui l'application reste **une seule application** (une adresse, un backend) : ces règles ne changent rien au
fonctionnement, elles rendent seulement le passage aux microservices simple le jour où il sera décidé.
