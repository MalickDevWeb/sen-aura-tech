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
   Seule exception : `app/App.tsx` importe directement `CartDrawer` et `MaintenanceControlPanel`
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

## Où ajouter quoi

- **Nouvelle page publique** : `features/<metier>/pages/MaPage.tsx`, exportée dans `features/<metier>/index.ts`,
  puis ajout de l'onglet dans `app/router/tabs.ts` (`PUBLIC_TABS`), d'un `lazy(() => import("@/features/<metier>"))`
  dans `app/App.tsx` et, si besoin, d'un lien dans `shared/layouts/public/site-nav.ts`.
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
