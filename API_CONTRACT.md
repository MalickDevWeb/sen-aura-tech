# Contrat de l'API SEN AURA TECH

> Fichier généré par `npm run contract` depuis `src/services/api/contract/endpoints.ts` — ne pas modifier à la main.
> C'est la spécification que le backend Rust respecte (contrat exécutable : `npm run test:conformite`).

## Branchement du frontend

Le site parle toujours au vrai backend : `/api/*` est relayé par Next vers le serveur Rust (`next.config.ts`,
`API_BACKEND_URL`, par défaut Render). Il n'existe plus de mode démo ni de données simulées.

Toute communication réseau passe par `src/services/api` : `request(method, path, { body, query, headers })` → `{ ok, status, data, error }`.

## Conventions

- Corps JSON. Succès : `{ "success": true, ...données }`. Échec : `{ "success": false, "error": "message en français" }`.
- Authentification « httpOnly pur » : la session est portée **uniquement** par des cookies httpOnly posés par le serveur,
  `sat_session` (7 jours) et `sat_consultation` (« Voir comme », 15 min, prioritaire s'il est valable), renvoyés par le
  navigateur (`credentials: "include"`). Le frontend ne reçoit, ne garde et n'envoie **aucun jeton** (pas d'en-tête
  `Authorization`, pas de `token` dans les réponses) ; il relit l'état par `GET /api/auth/session`.
- Session : `{ sub, role, activeProfile, sessionVersion, readOnly?, impersonatedBy?, exp }`. `role` = profil actif.
  Changer ou réinitialiser le PIN, suspendre, supprimer ou changer le rôle d'un compte incrémente sa `sessionVersion` :
  ses sessions ouvertes deviennent invalides (401) ; après son propre changement de PIN, la session de l'appareil est réémise.
- CSRF : le serveur réel refuse toute méthode autre que GET dont l'en-tête `Origin` n'est pas autorisé
  (403 « Origine de la requête non autorisée. »).
- Colonne « Accès » : `public`, `connecté` (toute session valide) ou liste de rôles — **l'ADMIN passe toujours**.
- Session « Voir comme » (`readOnly`, 15 min, journalisée) : toute méthode autre que GET → **403** (sauf `POST /api/auth/logout`).
- Codes : 400 invalide · 401 pas de session · 403 rôle / propriétaire / lecture seule · 404 introuvable · 409 doublon · 413 trop lourd · 415 type refusé.
- Cloisonnement : chacun ne voit que ses données (vendeur → ses produits et les commandes qui les contiennent ; formateur → ses formations ;
  client, prestataire, ambassadeur, partenaire → les leurs). L'admin voit tout. La configuration du site est **globale**.
- Paiements Wave / Orange Money : jamais de faux « payé » (EN_ATTENTE → PAYÉ par action admin).

## Domaines et futurs microservices

Chaque route appartient à un domaine métier (`src/services/api/contexts.ts`). Aujourd'hui tout est servi par la même adresse ;
chaque domaine pourra devenir un service indépendant (sa base de données, ses règles) : il suffira de renseigner
`NEXT_PUBLIC_API_URL_<DOMAINE>` (ex. `NEXT_PUBLIC_API_URL_COMMERCE`), ou de router par préfixe dans une passerelle.
Un service ne lit jamais la base d'un autre ; la session (cookie httpOnly) émise par « identite » est acceptée par tous.

| Domaine | Futur service | Préfixes | Routes |
| --- | --- | --- | --- |
| Identité & accès (`identite`) | `identity-service` | `/api/v1/identite`, `/api/v1/plateforme`, `/api/auth`, `/api/profiles`, `/api/admin/users`, `/api/admin/profiles`, `/api/admin/view-as`, `/api/admin/security`, `/api/admin/audit-log`, `/api/admin/spaces`, `/api/users`, `/api/db/users`, `/api/security` | 42 |
| Commerce (boutique, vendeurs, commandes) (`commerce`) | `commerce-service` | `/api/v1/commerce`, `/api/db/products`, `/api/products`, `/api/checkout`, `/api/orders`, `/api/db/orders`, `/api/vendor`, `/api/admin/orders` | 20 |
| Prestations (pros, missions, réservations) (`prestations`) | `services-service` | `/api/v1/prestations`, `/api/pro`, `/api/marketplace`, `/api/db/bookings`, `/api/db/providers`, `/api/providers`, `/api/admin/providers`, `/api/client` | 33 |
| Academy (formations, formateurs, certificats) (`academy`) | `academy-service` | `/api/v1/academy`, `/api/courses`, `/api/db/courses`, `/api/trainer`, `/api/certificates`, `/api/admin/academy`, `/api/classroom` | 38 |
| Devis & projets (`devis`) | `quotes-service` | `/api/v1/devis`, `/api/quotes`, `/api/db/quotes` | 8 |
| Intelligence commerciale (`intelligence`) | `intelligence-service` | `/api/v1/intelligence` | 21 |
| Programme ambassadeurs (`ambassadeurs`) | `ambassadors-service` | `/api/v1/ambassadeurs`, `/api/ambassadors` | 24 |
| Partenaires (`partenaires`) | `partners-service` | `/api/v1/partenaires`, `/api/partners` | 14 |
| Support, notifications & documents (`support`) | `support-service` | `/api/v1/support`, `/api/v1/documents`, `/api/admin/document-shares`, `/api/document-shares`, `/api/tickets`, `/api/email`, `/api/whatsapp`, `/api/notifications`, `/api/documents`, `/api/invoices`, `/api/ai`, `/api/community` | 17 |
| Avis clients & fiabilité (`avis`) | `reviews-service` | `/api/v1/avis`, `/api/reviews`, `/api/admin/reliability`, `/api/admin/reviews` | 7 |
| Contenu du site & médias (`contenu`) | `content-service` | `/api/v1/contenu`, `/api/v1/techniques`, `/api/config`, `/api/admin/config`, `/api/media`, `/api/upload`, `/api/health` | 27 |
| Paiements (Wave, Orange Money, reversements) (`paiements`) | `payments-service` | `/api/v1/paiements` | 16 |
| Abonnements des profils pro (`abonnements`) | `subscriptions-service` | `/api/v1/abonnements` | 5 |

⚠️ Routes sans domaine : `GET /api/admin/trash/ambassadors`, `POST /api/admin/trash/ambassadors/:id/restore`, `GET /api/admin/trash`, `POST /api/admin/trash/:id/restore`, `DELETE /api/admin/trash/:id`, `POST /api/admin/trash/bulk-purge`

## Socle — contrat figé

### `POST /api/auth/verify-pin`

- **Domaine** : Identité & accès → `identity-service`
- **Accès** : public
- **Requête** : { phone: string (9 chiffres ou +221…), pin: string (4–6 chiffres) }
- **Réponse** : { account: AccountDTO } + cookie httpOnly sat_session (7 jours)
- **Erreurs** : 400 Téléphone ou PIN manquant ; 401 PIN incorrect ; 403 Compte suspendu, ou bloqué 15 min après 5 échecs ; 404 Numéro sans compte (« Ce numéro n'a pas encore de compte configuré. »)
- **Notes** : Aucun jeton dans la réponse : la session { sub, role, activeProfile, sessionVersion, exp } est portée par le cookie httpOnly sat_session, invisible du JavaScript. Mode http : en-tête Origin autorisé requis (sinon 403 « Origine de la requête non autorisée. », protection CSRF).

### `GET /api/auth/session`

- **Domaine** : Identité & accès → `identity-service`
- **Accès** : public
- **Requête** : Cookies httpOnly uniquement : sat_consultation s'il existe (et est valable), sinon sat_session
- **Réponse** : SessionDTO { account, activeProfile, readOnly, impersonatedBy, expiresAt }
- **Erreurs** : 401 « Aucune session active. » : pas de cookie, cookie expiré ou session révoquée (le cookie est alors effacé)
- **Notes** : Source de l'état de session du navigateur (rechargement, après « Voir comme » démarrer / terminer). Aucun jeton rendu. Révocation : la sessionVersion du compte (PIN changé ou réinitialisé, suspension, suppression, changement de rôle) invalide les sessions existantes.

### `POST /api/auth/logout`

- **Domaine** : Identité & accès → `identity-service`
- **Accès** : public
- **Réponse** : {}
- **Notes** : Efface les cookies sat_session ET sat_consultation. Autorisé même en lecture seule.

### `POST /api/auth/update-pin`

- **Domaine** : Identité & accès → `identity-service`
- **Accès** : connecté
- **Requête** : pinUpdateSchema : { currentPin: 4 chiffres, newPin: 4 chiffres, pas de suite triviale (1111, 1234…), différent de l'actuel } → 400 + fieldErrors
- **Réponse** : { message } + cookie sat_session réémis (nouvelle sessionVersion)
- **Erreurs** : 400 Champs manquants, format, ou nouveau = ancien ; 401 PIN actuel incorrect ; 401 Pas de session valide
- **Notes** : Incrémente la sessionVersion du compte : ses sessions sur les autres appareils sont fermées (401) ; celle de cet appareil est réémise (le cookie sat_session est reposé), l'utilisateur reste connecté.

### `POST /api/auth/check-uniqueness`

- **Domaine** : Identité & accès → `identity-service`
- **Accès** : public
- **Requête** : { phone: string, email?: string }
- **Réponse** : { available: boolean, isPhoneTaken: boolean, isEmailTaken: boolean }

### `POST /api/db/users/sync`

- **Domaine** : Identité & accès → `identity-service`
- **Accès** : public
- **Requête** : { user: { fullName, phone, email?, role, region }, pin, referrerCode? } — visiteur ; { user: { id, …champs } } — connecté
- **Réponse** : Visiteur : 201 { user: AccountDTO, account: AccountDTO, referrerAccepted? } + cookie httpOnly sat_session. Connecté : { user: AccountDTO }
- **Erreurs** : 400 Données manquantes / nom absent ; 401 Visiteur sans numéro valide ou PIN ; 403 Utilisateur non admin modifiant un autre compte ; 404 Compte à modifier introuvable ; 409 Numéro ou email déjà utilisé (inscription)
- **Notes** : Inscription : rôle demandé accepté parmi CLIENT / PROFESSIONAL / VENDEUR / FORMATEUR (jamais ADMIN ni AMBASSADOR) ; un rôle pro démarre EN_ATTENTE (proApproved=false) avec un profil PENDING. Un utilisateur ne modifie que nom / email / région ; l'admin peut tout modifier (rôle, statut pro, PIN ; un changement de rôle ou de PIN révoque les sessions du compte). Email jamais inventé : vide si non fourni. Écart avec l'ancien backend Express : 409 (au lieu de 401) pour un numéro déjà inscrit ; rôle pro conservé (au lieu de forcé CLIENT). Nom de route hérité : un futur `POST /api/auth/register` + `PATCH /api/users/:id` serait plus clair. Parrainage (M12) : referrerCode = matricule mémorisé depuis un lien ?amb= (rogné, majuscules, 5–30 A-Z 0-9 -, mal formé = ignoré sans erreur), jamais enregistré sur le compte ; ambassadeur actif → prospect « Parrainage inscription » (aucune commission). Réponse : `referrerAccepted` (facultatif), présent seulement si un code a été envoyé ; vrai si le matricule est retenu.

### `GET /api/profiles`

- **Domaine** : Identité & accès → `identity-service`
- **Accès** : connecté
- **Réponse** : { profiles: ProfileRowDTO[] } (profils de l'utilisateur, abonnements du plus récent au plus ancien)
- **Erreurs** : 401 Pas de session valide

### `POST /api/profiles`

- **Domaine** : Identité & accès → `identity-service`
- **Accès** : connecté
- **Requête** : ProfileActivationRequestDTO { profile: { profileType: VENDEUR|PROFESSIONAL|FORMATEUR|AMBASSADOR, … }, subscription: { planId, planName, … } }
- **Réponse** : 201 { profile: ProfileRowDTO, subscription: ProfileSubscriptionRowDTO }
- **Erreurs** : 400 CLIENT/ADMIN, type inconnu, formule invalide ; 401 Pas de session valide ; 409 Une demande d'abonnement est déjà en attente de paiement pour ce profil. ; 422 Essai demandé sans jours d'essai ou déjà utilisé pour ce type de profil (L'essai gratuit n'est pas disponible pour cette formule.)
- **Notes** : Le profil reste PENDING et l'abonnement PENDING_PAYMENT jusqu'au paiement confirmé (objet SUBSCRIPTION) ou à la validation par l'admin (jamais de faux « payé »). Essai (paymentMethod FREE) : prix 0, aucun paiement ; l'essai démarre (TRIAL) quand l'admin valide le profil.

### `POST /api/profiles/:id/switch`

- **Domaine** : Identité & accès → `identity-service`
- **Accès** : connecté
- **Requête** : :id = id d'un profil de l'utilisateur, ou "CLIENT", ou le rôle principal du compte
- **Réponse** : { activeProfile: ProfileType, profile: ProfileRowDTO | null } + cookie sat_session remplacé
- **Erreurs** : 403 Profil d'un autre utilisateur, non ACTIVE ou sans abonnement ACTIVE/TRIAL ; 401 Pas de session valide
- **Notes** : La nouvelle session (cookie) porte role = activeProfile = profil choisi ; la session rechargée garde ce profil.

### `GET /api/config`

- **Domaine** : Contenu du site & médias → `content-service`
- **Accès** : public
- **Réponse** : { config: SystemConfig | null } (null = valeurs par défaut du frontend)
- **Notes** : Configuration GLOBALE du site (textes, contacts, cofondateurs, vitrine, maintenance) : identique pour tous les visiteurs.

### `PUT /api/admin/config`

- **Domaine** : Contenu du site & médias → `content-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `contenu.site` : modifier
- **Requête** : { config: SystemConfig }
- **Réponse** : { updatedAt: string }
- **Erreurs** : 400 Config absente ou non objet ; 413 > 1 Mo ; 401 Pas de session valide ; 403 Rôle insuffisant ou jeton « Voir comme » (écriture)

### `POST /api/v1/contenu/categories`

- **Domaine** : Contenu du site & médias → `content-service`
- **Accès** : ADMIN, VENDEUR, FORMATEUR
- **Requête** : { scope: CategoryScope, label: string, parentId?: string }
- **Réponse** : { category: BusinessCategory }
- **Erreurs** : 400 Domaine ou libellé invalide ; 401 Pas de session valide ; 403 Rôle non autorisé dans ce domaine ou session en lecture seule ; 409 Catégorie déjà présente dans ce domaine
- **Notes** : ADMIN peut gérer tous les domaines ; VENDEUR peut créer dans products/vendors ; FORMATEUR dans academy. Les catégories et leur propriétaire sont conservés dans la configuration persistée du site.

### `DELETE /api/v1/contenu/categories/{scope}/{id}`

- **Domaine** : Contenu du site & médias → `content-service`
- **Accès** : ADMIN, VENDEUR, FORMATEUR
- **Requête** : scope et id dans le chemin
- **Réponse** : { id: string, scope: CategoryScope }
- **Erreurs** : 401 Pas de session valide ; 403 Rôle non autorisé dans ce domaine ou catégorie appartenant à un autre compte ; 404 Catégorie introuvable
- **Notes** : ADMIN peut supprimer dans tous les domaines ; VENDEUR et FORMATEUR ne peuvent supprimer que leurs propres catégories.

### `GET /api/health`

- **Domaine** : Contenu du site & médias → `content-service`
- **Accès** : public
- **Réponse** : { service, databaseConfigured: boolean, readDatabase: boolean, outboxLagSeconds: number, timestamp }

### `GET /api/db/products`

- **Domaine** : Commerce (boutique, vendeurs, commandes) → `commerce-service`
- **Accès** : public
- **Réponse** : { products: ProductDTO[] } — produits PUBLIÉS de tous les vendeurs (vendorId, vendorName)
- **Notes** : Lecture publique uniquement ; écritures = domaine b.

### `GET /api/courses`

- **Domaine** : Academy (formations, formateurs, certificats) → `academy-service`
- **Accès** : public
- **Réponse** : { courses: CourseDTO[], count } — formations PUBLIÉES (alias GET /api/db/courses)

### `GET /api/db/providers`

- **Domaine** : Prestations (pros, missions, réservations) → `services-service`
- **Accès** : public
- **Réponse** : { providers: ProfessionalDTO[] }

### `POST /api/upload`

- **Domaine** : Contenu du site & médias → `content-service`
- **Accès** : connecté
- **Requête** : { file: data URL base64, filename, folder (liste MEDIA_FOLDERS), resourceType: image|video|auto }
- **Réponse** : UploadResultDTO { secure_url, public_id, format, bytes, original_filename, resource_type }
- **Erreurs** : 400 Fichier non data URL ou dossier non autorisé ; 413 Image > 10 Mo, vidéo > 50 Mo, PDF > 20 Mo ; 415 Type non accepté (jpeg/png/webp/gif, mp4/webm/quicktime, pdf) ; 401 Pas de session valide
- **Notes** : Compatibilité : le frontend envoie désormais le fichier directement à Cloudinary après signature (POST /api/v1/techniques/medias/signatures). Règles dans contract/media.ts. Le backend envoie le fichier au stockage (Cloudinary) et renvoie son adresse https.

### `GET /api/upload/config`

- **Domaine** : Contenu du site & médias → `content-service`
- **Accès** : public
- **Réponse** : { configured: boolean, cloudName?, provider }
- **Notes** : configured = clés CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY et CLOUDINARY_API_SECRET présentes sur le serveur.

### `POST /api/quotes/submit`

- **Domaine** : Devis & projets → `quotes-service`
- **Accès** : connecté
- **Requête** : QuoteSubmitInput { pole, serviceTitle, projectType?, description, options?, budgetFCFA?, timeframe?, region, userName, userPhone, userEmail?, referrerCode?, partnerCode?, prospectId? }. prospectId : UUID d'un prospect existant, admin uniquement. Règles (quoteSubmitSchema) : pole ∈ POLE ; serviceTitle 2–150 ; projectType ≤ 80 ; description 10–3000 (texte brut, HTML refusé) ; options ≤ 12 × 60 ; budgetFCFA entier 0–500 000 000 ; timeframe ≤ 60 ; region 2–60 ; userName lettres 2–80 ; userPhone sénégalais (→ « +221 XX XXX XX XX ») ; userEmail facultatif ; referrerCode [A-Z0-9-] 5–30 facultatif. Champs courts : HTML et séquences SQL refusés.
- **Réponse** : 201 { quoteId: string, quote: QuoteDTO, referrerAccepted, partnerAccepted? } — 200 { quoteId, quote, duplicate: true } si la même demande (même compte, intitulé et description) a déjà été reçue il y a moins de 10 min (envoi idempotent).
- **Erreurs** : 400 Requête invalide : `{ error, fieldErrors }` (un message par champ) ; 401 Pas de session valide ; 403 Rôle insuffisant ou jeton « Voir comme » (écriture)
- **Notes** : Le serveur génère l'identifiant (DEV-AAAA-NNNN), fixe status EN_ATTENTE et createdAt ; il ignore userId/status/id envoyés. Non-admin : le devis appartient TOUJOURS au compte de la session (userName/userPhone par défaut = ceux du compte). Admin : création pour le compte d'un client — rattaché à l'utilisateur dont le téléphone correspond, sinon à un contact externe « ext-<9 chiffres> ». Parrainage : referrerCode conservé (avec referrerName) seulement si c'est le matricule d'un ambassadeur VALIDE et qu'il ne s'agit pas d'auto-parrainage ; sinon ignoré sans erreur (réponse `referrerAccepted: false`). Partenaire apporteur : partnerCode (PART-…, saisi ou lien ?partenaire= mémorisé) retenu avec partnerName si la fiche est VALIDE, sinon ignoré sans erreur ; `partnerAccepted` absent sans code.

### `GET /api/quotes`

- **Domaine** : Devis & projets → `quotes-service`
- **Accès** : connecté
- **Requête** : Query facultative : status ∈ EN_ATTENTE | EN_ETUDE | PROPOSITION_ENVOYEE | VALIDE | REFUSE
- **Réponse** : { quotes: QuoteDTO[], count: number } triés du plus récent au plus ancien
- **Erreurs** : 401 Pas de session valide
- **Notes** : Client / pro / partenaire… : uniquement SES devis (userId = session). Admin : tous les devis.

### `GET /api/db/quotes`

- **Domaine** : Devis & projets → `quotes-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `devis.devis` : lire
- **Réponse** : { quotes: QuoteDTO[], count: number }
- **Erreurs** : 401 Pas de session valide ; 403 Rôle insuffisant ou jeton « Voir comme » (écriture)
- **Notes** : Lecture admin de tous les devis (tableau de bord admin).

### `PUT /api/quotes/:id/proposal`

- **Domaine** : Devis & projets → `quotes-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `devis.devis` : modifier
- **Requête** : QuoteProposalInput { proposalAmountFCFA: entier 1–1 000 000 000, items?: { description 2–200, quantity 1–100 000, unitPriceFCFA, totalFCFA }[] (≤ 50), adminNotes? ≤ 3000, validUntil? (date ISO), assignedExpertName? ≤ 80, assignedExpertPhone? ≤ 30 }
- **Réponse** : { quote: QuoteDTO } — status PROPOSITION_ENVOYEE, clientDecision PENDING, publishedAt = maintenant
- **Erreurs** : 400 Requête invalide : `{ error, fieldErrors }` (un message par champ) ; 401 Pas de session valide ; 403 Rôle insuffisant ou jeton « Voir comme » (écriture) ; 404 Devis introuvable ; 409 Devis déjà accepté par le client (VALIDE) : proposition figée
- **Notes** : Re-publication possible tant que le client n'a pas accepté (y compris après un refus : nouvelle proposition). Journalisé (auditLog).

### `PUT /api/quotes/:id/decision`

- **Domaine** : Devis & projets → `quotes-service`
- **Accès** : connecté
- **Requête** : QuoteDecisionInput { decision: ACCEPTE | REFUSE (ACCEPTED | REJECTED acceptés), notes? ≤ 1000 }
- **Réponse** : { quote: QuoteDTO } — ACCEPTE → status VALIDE, clientDecision ACCEPTED ; REFUSE → status REFUSE, clientDecision REJECTED ; decidedAt
- **Erreurs** : 400 Requête invalide : `{ error, fieldErrors }` (un message par champ) ; 401 Pas de session valide ; 403 Devis d'un autre compte (seul le propriétaire — ou l'admin pour le compte du client — décide) ; jeton « Voir comme » ; 404 Devis introuvable ; 409 Aucune proposition en attente (pas encore chiffré, ou décision déjà enregistrée) ou proposition expirée (validUntil dépassé)

### `DELETE /api/quotes/:id`

- **Domaine** : Devis & projets → `quotes-service`
- **Accès** : connecté
- **Requête** : Admin : { confirmationPin: 4–6 chiffres } ; client : vide
- **Réponse** : { message } — devis admin placé dans la corbeille, demande client supprimée
- **Erreurs** : 401 Pas de session valide ; 403 Devis d'un autre compte ; jeton « Voir comme » ; 404 Devis introuvable ; 409 Propriétaire non admin : seule une demande EN_ATTENTE (pas encore étudiée) peut être annulée ; 409 Devis accepté (VALIDE), annulé (ANNULE) ou réglé
- **Notes** : Admin : PIN requis, le devis est placé dans la corbeille. Client : supprime uniquement sa propre demande non traitée. Devis accepté, annulé ou réglé : utiliser POST /api/v1/devis/admin/devis/:id/annulation.

### `GET /api/tickets`

- **Domaine** : Support, notifications & documents → `support-service`
- **Accès** : connecté
- **Permission d'équipe** : `support.tickets` : lire
- **Réponse** : { tickets: SupportTicketDTO[], count }
- **Erreurs** : 401 Pas de session valide
- **Notes** : Utilisateur : SES tickets ; admin : tous.

### `POST /api/tickets`

- **Domaine** : Support, notifications & documents → `support-service`
- **Accès** : connecté
- **Requête** : TicketCreateInput { subject 2–150, description 10–3000, category? ≤ 60, priority? ∈ Basse|Moyenne|Haute|Urgente } (ticketCreateSchema)
- **Réponse** : 201 { ticket: SupportTicketDTO } — status OUVERT ; le premier message = description
- **Erreurs** : 400 Requête invalide : `{ error, fieldErrors }` (un message par champ) ; 401 Pas de session valide ; 403 Rôle insuffisant ou jeton « Voir comme » (écriture)
- **Notes** : Le ticket appartient au compte de la session (userId/userName envoyés ignorés). pole déduit de category si c'est un pôle, sinon SOLUTIONS_NUMERIQUES.

### `POST /api/tickets/:id/messages`

- **Domaine** : Support, notifications & documents → `support-service`
- **Accès** : connecté
- **Requête** : { text: 2–3000 } (ticketMessageSchema)
- **Réponse** : { ticket: SupportTicketDTO }
- **Erreurs** : 400 Requête invalide : `{ error, fieldErrors }` (un message par champ) ; 401 Pas de session valide ; 403 Ticket d'un autre compte ; lecture seule ; 404 Ticket introuvable ; 409 Ticket résolu (le rouvrir via le statut)
- **Notes** : Propriétaire ou admin. Réponse de l'admin → ticket EN_COURS.

### `PUT /api/tickets/:id/status`

- **Domaine** : Support, notifications & documents → `support-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `support.tickets` : modifier
- **Requête** : { status: OUVERT | EN_COURS | RESOLU }
- **Réponse** : { ticket: SupportTicketDTO }
- **Erreurs** : 400 Requête invalide : `{ error, fieldErrors }` (un message par champ) ; 401 Pas de session valide ; 403 Rôle insuffisant ou jeton « Voir comme » (écriture) ; 404 Ticket introuvable

### `POST /api/partners/apply`

- **Domaine** : Partenaires → `partners-service`
- **Accès** : public
- **Requête** : PartnerApplyInput { name lettres 2–80, email, phone sénégalais, company? ≤ 120, city ≤ 60, domain ≤ 60, motivation? ≤ 2000 }
- **Réponse** : 201 { partnerId } — fiche partenaire EN_ATTENTE (validée par l'admin)
- **Erreurs** : 400 Requête invalide : `{ error, fieldErrors }` (un message par champ) ; 409 Une candidature EN_ATTENTE ou un partenariat VALIDE existe déjà pour ce téléphone ou cet e-mail
- **Notes** : Pas de rôle PARTENAIRE : un partenaire est un compte (CLIENT en général) relié à une fiche partenaire (userId) — rattachée à la session si présente.

### `GET /api/partners/me`

- **Domaine** : Partenaires → `partners-service`
- **Accès** : connecté
- **Réponse** : { partner: PartnerDTO }
- **Erreurs** : 401 Pas de session valide ; 404 Aucune fiche partenaire liée à ce compte

### `GET /api/partners/projects`

- **Domaine** : Partenaires → `partners-service`
- **Accès** : connecté
- **Permission d'équipe** : `partenaires.projets` : lire
- **Requête** : Admin uniquement : ?partnerId= pour filtrer
- **Réponse** : { projects: PartnerProjectDTO[] }
- **Erreurs** : 401 Pas de session valide ; 404 Aucune fiche partenaire liée à ce compte
- **Notes** : Cloisonnement : le partenaire ne voit QUE les projets de sa fiche ; admin : tous (ou ceux de partnerId).

### `GET /api/partners/stats`

- **Domaine** : Partenaires → `partners-service`
- **Accès** : connecté
- **Requête** : Admin : ?partnerId= obligatoire
- **Réponse** : { stats: PartnerStatsDTO }
- **Erreurs** : 401 Pas de session valide ; 400 Admin sans partnerId ; 404 Aucune fiche partenaire
- **Notes** : Commission acquise quand le projet est PAYE (client a payé) ; LIVRE = en attente ; EN_COURS = prévisionnel. availableFCFA = acquis − (versé + demandé).

### `GET /api/partners/payouts`

- **Domaine** : Partenaires → `partners-service`
- **Accès** : connecté
- **Permission d'équipe** : `partenaires.partenaires` : lire
- **Réponse** : { payouts: PartnerPayoutDTO[] }
- **Erreurs** : 401 Pas de session valide ; 404 Aucune fiche partenaire
- **Notes** : Partenaire : ses retraits ; admin : tous.

### `POST /api/partners/payouts/request`

- **Domaine** : Partenaires → `partners-service`
- **Accès** : connecté
- **Requête** : PartnerPayoutRequestInput { amountFCFA entier 5 000–50 000 000, method ∈ WAVE | ORANGE_MONEY | VIREMENT, phone sénégalais }
- **Réponse** : 201 { payout: PartnerPayoutDTO } — EN_ATTENTE (versement effectué par l'admin, jamais « payé » d'office)
- **Erreurs** : 400 Requête invalide : `{ error, fieldErrors }` (un message par champ) ; 401 Pas de session valide ; 403 Fiche partenaire non validée ; lecture seule ; 404 Aucune fiche partenaire ; 409 Montant supérieur au disponible, ou une demande est déjà EN_ATTENTE

### `GET /api/partners/verify/:partnerId`

- **Domaine** : Partenaires → `partners-service`
- **Accès** : public
- **Requête** : partnerVerifySchema : partnerId = PART-[A-Z0-9-]{3,20} (majuscules)
- **Réponse** : { partner: PartnerPublicCardDTO } — fiche publique (jamais de téléphone ni d'e-mail) ; active = statut VALIDE
- **Erreurs** : 404 Numéro inconnu, invalide, partenaire en attente ou refusé
- **Notes** : Ouverte par le QR code du badge partenaire (/ecosysteme?partenaire=<ID>, ancien format /?tab=ecosystem&partenaire=<ID> accepté). SUSPENDU → active=false (carte non valable).

### `GET /api/partners/directory`

- **Domaine** : Partenaires → `partners-service`
- **Accès** : public
- **Réponse** : { partners: PartnerPublicCardDTO[] } — partenaires actifs (48 au plus), les plus anciens d'abord
- **Notes** : Annuaire public des partenaires validés sur « Partenaires & écosystème » (jamais de téléphone ni d'e-mail).

### `GET /api/partners`

- **Domaine** : Partenaires → `partners-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `partenaires.partenaires` : lire
- **Réponse** : { partners: PartnerDTO[] }
- **Erreurs** : 401 Pas de session valide ; 403 Rôle insuffisant ou jeton « Voir comme » (écriture)

### `PUT /api/partners/:id/status`

- **Domaine** : Partenaires → `partners-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `partenaires.partenaires` : valider
- **Requête** : { status: EN_ATTENTE | VALIDE | REFUSE | SUSPENDU } (VALIDE enregistre validatedAt la première fois)
- **Réponse** : { partner: PartnerDTO }
- **Erreurs** : 400 Requête invalide : `{ error, fieldErrors }` (un message par champ) ; 401 Pas de session valide ; 403 Rôle insuffisant ou jeton « Voir comme » (écriture) ; 404 Fiche introuvable ; 409 Fiche anonymisée (compte supprimé) : « Cette fiche a été anonymisée (compte supprimé) et ne peut plus changer. »
- **Notes** : Fiche anonymisée : anonymizedAt renseigné, contact effacé, statut SUSPENDU définitif (affichée « Compte supprimé »).

### `POST /api/invoices/generate`

- **Domaine** : Support, notifications & documents → `support-service`
- **Accès** : connecté
- **Requête** : InvoiceGenerateInput { items: { description 2–200, quantity? 1–100 000, unitPriceFCFA?, totalFCFA }[] (1–100), clientName?, clientPhone?, clientEmail?, clientAddress? ≤ 200, paymentMethod? ≤ 30, documentType? ≤ 40, includeVAT?: boolean (TVA 18 %), sourceId? }
- **Réponse** : 201 { invoice: InvoiceDocumentDTO } — numéro FAC-AAAA-NNNN, statut EN_ATTENTE, totaux recalculés par le serveur (jamais ceux du navigateur)
- **Erreurs** : 400 Requête invalide : `{ error, fieldErrors }` (un message par champ) ; 401 Pas de session valide ; 403 Rôle insuffisant ou jeton « Voir comme » (écriture)
- **Notes** : Non-admin : le client du document est TOUJOURS le compte de la session (nom/téléphone imposés ; e-mail/adresse facultatifs). Admin : client libre. Facture enregistrée (vérifiable par son numéro).

### `POST /api/documents/archive`

- **Domaine** : Support, notifications & documents → `support-service`
- **Accès** : connecté
- **Requête** : DocumentArchiveInput { documentType: certificate | invoice | quote, documentId ≤ 80, url (https:// Cloudinary), publicId? ≤ 200 }
- **Réponse** : 201 { archiveId }
- **Erreurs** : 400 Requête invalide : `{ error, fieldErrors }` (un message par champ) ; 401 Pas de session valide ; 403 Rôle insuffisant ou jeton « Voir comme » (écriture)
- **Notes** : Référence du PDF archivé (après POST /api/upload). Étape facultative : le frontend ne bloque JAMAIS un téléchargement sur cet appel.

### `POST /api/email/send`

- **Domaine** : Support, notifications & documents → `support-service`
- **Accès** : connecté
- **Requête** : EmailSendInput { to (e-mail), subject 2–200, body 2–10 000 (texte brut), invoiceNumber? }
- **Réponse** : 202 { messageId, queued: true, message } — e-mail mis en file d'attente
- **Erreurs** : 400 Requête invalide : `{ error, fieldErrors }` (un message par champ) ; 401 Pas de session valide ; 403 Non-admin : destinataire différent de l'e-mail de son propre compte ; lecture seule ; 429 Plus de 10 e-mails en 10 min pour ce compte

### `POST /api/whatsapp/send-template`

- **Domaine** : Support, notifications & documents → `support-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `techniques.notifications` : creer
- **Requête** : WhatsAppTemplateInput { phone sénégalais, templateName ∈ WELCOME_ACTIVATION_PRO | ACCOUNT_PENDING | QUOTE_PROPOSAL_READY | INVOICE_PAYMENT_REMINDER, fullName?, role?, status? }
- **Réponse** : 202 { messageId, queued: true, message }
- **Erreurs** : 400 Requête invalide : `{ error, fieldErrors }` (un message par champ) ; 401 Pas de session valide ; 403 Rôle insuffisant ou jeton « Voir comme » (écriture)
- **Notes** : Modèles WhatsApp Business pré-approuvés uniquement (jamais de texte libre).

### `POST /api/notifications/pro-receipt`

- **Domaine** : Support, notifications & documents → `support-service`
- **Accès** : public
- **Requête** : ProReceiptInput { phone sénégalais, fullName ≤ 120, email?, role ∈ PROFESSIONAL | FORMATEUR | VENDEUR, status? }
- **Réponse** : 202 { queued: true } — 200 { queued: false, duplicate: true } si un accusé a déjà été envoyé à ce numéro dans l'heure
- **Erreurs** : 400 Requête invalide : `{ error, fieldErrors }` (un message par champ)
- **Notes** : Accusé de réception d'une inscription pro (WhatsApp/e-mail). Limité à 1 par numéro et par heure (anti-abus).

### `POST /api/ai/chat`

- **Domaine** : Support, notifications & documents → `support-service`
- **Accès** : public
- **Requête** : AiChatInput { message: 2–25 000 caractères (question + document texte joint éventuel), HTML refusé }
- **Réponse** : AiChatResponseDTO { response: string (Markdown léger : **gras**, puces), demo?: boolean, suggestedPole?, suggestedServiceTitle? }
- **Erreurs** : 400 Requête invalide : `{ error, fieldErrors }` (un message par champ) ; 429 Trop de questions (20 / 10 min par session ou IP) ; 503 Service d'IA indisponible
- **Notes** : Le backend appelle le modèle côté serveur (jamais de clé dans le navigateur). Sans clé d'IA configurée, il renvoie des réponses préparées en français, marquées `demo: true`, orientées vers les services et la demande de devis.

### `GET /api/vendor/products`

- **Domaine** : Commerce (boutique, vendeurs, commandes) → `commerce-service`
- **Accès** : VENDEUR
- **Permission d'équipe** : `commerce.produits` : lire
- **Réponse** : { count: number, products: VendorProductDTO[] } (plus récents d'abord, tous statuts)
- **Erreurs** : 401 Pas de session valide ; 403 Rôle insuffisant ou jeton « Voir comme » (écriture)
- **Notes** : Uniquement les produits dont vendorId = utilisateur du jeton. ADMIN : tout le catalogue.

### `POST /api/vendor/products`

- **Domaine** : Commerce (boutique, vendeurs, commandes) → `commerce-service`
- **Accès** : VENDEUR
- **Requête** : ProductInputDTO (name, category, priceFCFA, stock, mainMediaUrl obligatoires ; status PUBLIE|BROUILLON, défaut PUBLIE). Règles : name 2–160 car. ; category 2–150 ; brand ≤ 80 ; priceFCFA entier 1–100 000 000 ; stock entier 0–100 000 ; mainMediaUrl = https://…, chemin /…, data:image|video/…;base64 ou blob:, ≤ 1,5 Mo de texte ; mediaType image|video ; galleryImages ≤ 3 médias ; description ≤ 5000 (retours à la ligne permis) ; specs ≤ 20 paires (clé ≤ 60, valeur ≤ 200). Alias acceptés : title→name, price→priceFCFA, image/imageUrl→mainMediaUrl. Clés inconnues ignorées (ownerId, vendorId, id…).
- **Réponse** : 201 { product: VendorProductDTO }
- **Erreurs** : 400 Corps invalide → { error, fieldErrors: { champ: message } } ; 401 Pas de session valide ; 403 Rôle, lecture seule, ou boutique en attente de validation (« Votre boutique est en attente de validation… »)
- **Notes** : id généré par le serveur ; vendorId = sub ; vendorName = nom de la fiche boutique. Un produit PUBLIE apparaît aussitôt dans GET /api/db/products (boutique publique).

### `PUT /api/vendor/products/:id`

- **Domaine** : Commerce (boutique, vendeurs, commandes) → `commerce-service`
- **Accès** : VENDEUR
- **Requête** : ProductInputDTO partiel (ex. { stock }). Règles : name 2–160 car. ; category 2–150 ; brand ≤ 80 ; priceFCFA entier 1–100 000 000 ; stock entier 0–100 000 ; mainMediaUrl = https://…, chemin /…, data:image|video/…;base64 ou blob:, ≤ 1,5 Mo de texte ; mediaType image|video ; galleryImages ≤ 3 médias ; description ≤ 5000 (retours à la ligne permis) ; specs ≤ 20 paires (clé ≤ 60, valeur ≤ 200). Alias acceptés : title→name, price→priceFCFA, image/imageUrl→mainMediaUrl. Clés inconnues ignorées (ownerId, vendorId, id…).
- **Réponse** : { product: VendorProductDTO }
- **Erreurs** : 400 Corps invalide → { error, fieldErrors: { champ: message } } ; 401 Pas de session valide ; 403 Produit d'un autre vendeur (« Ce produit appartient à une autre boutique. ») ou produit SUSPENDU par l'admin ; 404 Produit introuvable

### `DELETE /api/vendor/products/:id`

- **Domaine** : Commerce (boutique, vendeurs, commandes) → `commerce-service`
- **Accès** : VENDEUR
- **Réponse** : { id }
- **Erreurs** : 401 Pas de session valide ; 403 Produit d'un autre vendeur ; 404 Produit introuvable
- **Notes** : Les commandes passées gardent leur instantané du produit.

### `GET /api/vendor/orders`

- **Domaine** : Commerce (boutique, vendeurs, commandes) → `commerce-service`
- **Accès** : VENDEUR
- **Réponse** : { count: number, orders: VendorOrderDTO[] } (plus récentes d'abord)
- **Erreurs** : 401 Pas de session valide ; 403 Rôle insuffisant ou jeton « Voir comme » (écriture)
- **Notes** : Commandes contenant au moins une ligne dont product.vendorId = sub. `items` = SES lignes seulement, `vendorSubtotalFCFA` = leur somme ; `isShared` vrai si d'autres vendeurs sont présents ; `canUpdateStatus` = !isShared && statut non terminal. Le total global n'est jamais renvoyé.

### `PUT /api/vendor/orders/:id/status`

- **Domaine** : Commerce (boutique, vendeurs, commandes) → `commerce-service`
- **Accès** : VENDEUR
- **Requête** : { status: EN_ATTENTE | EN_PREPARATION | EXPEDIEE | LIVREE | ANNULEE }
- **Réponse** : { order: VendorOrderDTO }
- **Erreurs** : 400 Corps invalide → { error, fieldErrors: { champ: message } } ; 401 Pas de session valide ; 403 Commande partagée avec d'autres vendeurs (« Cette commande contient aussi des articles d'autres boutiques : son statut est géré par SEN AURA TECH. ») ; 404 Commande introuvable ou ne contenant aucun produit du vendeur ; 409 Commande déjà LIVREE / ANNULEE, ou annulation d'une commande déjà expédiée
- **Notes** : ANNULEE restitue le stock des lignes. Journalisé (auditLog).

### `GET /api/vendor/profile`

- **Domaine** : Commerce (boutique, vendeurs, commandes) → `commerce-service`
- **Accès** : VENDEUR
- **Réponse** : { profile: VendorShopProfileDTO | null }
- **Erreurs** : 401 Pas de session valide ; 403 Rôle insuffisant ou jeton « Voir comme » (écriture)
- **Notes** : Fiche de la boutique du vendeur du jeton uniquement.

### `POST /api/vendor/profile`

- **Domaine** : Commerce (boutique, vendeurs, commandes) → `commerce-service`
- **Accès** : VENDEUR
- **Requête** : VendorShopProfileInputDTO — shopName 2–120 (obligatoire) ; category ≤ 150 ; region ≤ 60 ; address ≤ 200 ; phone vide ou sénégalais (9 chiffres, 70/71/75/76/77/78/33) ; description ≤ 3000 ; guarantees ≤ 2000 (une par ligne) ; logo vide ou média (mêmes formats que mainMediaUrl) ; isOpen booléen.
- **Réponse** : { profile: VendorShopProfileDTO }
- **Erreurs** : 400 Corps invalide → { error, fieldErrors: { champ: message } } ; 401 Pas de session valide ; 403 Rôle insuffisant ou jeton « Voir comme » (écriture)
- **Notes** : Le nouveau shopName est recopié dans vendorName de ses produits. isOpen=false : ses produits ne peuvent plus être commandés (409 au paiement).

### `POST /api/checkout/process`

- **Domaine** : Commerce (boutique, vendeurs, commandes) → `commerce-service`
- **Accès** : public
- **Requête** : CheckoutRequestDTO { items: [{ productId (A-Z a-z 0-9 _ -, ≤ 80), quantity 1–99 }] (1–50 lignes), paymentMethod: wave | orange_money, customer: { fullName? (lettres, 2–80), phone? (sénégalais), address 3–200, region? ≤ 60 }, channel?: PANIER | EXPRESS, referrerCode? (matricule du parrain mémorisé depuis un lien ?amb= ; rogné, majuscules, 5–30 A-Z 0-9 - ; mal formé = ignoré sans erreur) }. Sans session : fullName et phone obligatoires (commande invité).
- **Réponse** : 201 CheckoutResponseDTO { order: ShopOrderDTO, payment: { method, status: "EN_ATTENTE", amountFCFA, reference }, referrerAccepted?, claimToken? } — claimToken : commande sans session seulement, jeton (24 h, rendu une seule fois) pour la rattacher au compte (nouveau.commerce.commandes.rattacher)
- **Erreurs** : 400 Corps invalide → { error, fieldErrors: { champ: message } } ; 403 Jeton « Voir comme » (lecture seule) ; 404 Produit introuvable ou non publié (fieldErrors["items.N.productId"]) ; 409 Stock insuffisant, ou boutique du vendeur fermée ; 422 Moyen de paiement désactivé par l'admin (« Ce moyen de paiement n'est pas disponible pour le moment. Choisissez-en un autre. ») : rien n'est enregistré, le panier est conservé
- **Notes** : Parrainage : referrerCode retenu seulement s'il désigne un ambassadeur actif qui n'est pas le client (referrerAccepted: true) ; sinon ignoré sans erreur (referrerAccepted: false) — un code invalide ne bloque jamais l'achat. Prix relus côté serveur ; chaque ligne porte product.vendorId / vendorName (instantané) ; stock décrémenté. Commande EN_ATTENTE, paiement EN_ATTENTE (jamais « payé » : le client règle par Wave / Orange Money en rappelant la référence, l'admin confirme via PUT /api/db/orders/:id). Avec session : userId = sub → visible dans GET /api/orders et GET /api/client/orders (domaine d). Sans session : guest = true.

### `GET /api/orders`

- **Domaine** : Commerce (boutique, vendeurs, commandes) → `commerce-service`
- **Accès** : connecté
- **Permission d'équipe** : `commerce.commandes` : lire
- **Réponse** : { count: number, orders: ShopOrderDTO[] } (plus récentes d'abord)
- **Erreurs** : 401 Pas de session valide
- **Notes** : Commandes dont userId = sub (toutes lignes, tous vendeurs). ADMIN : toutes. Même forme que GET /api/client/orders. Chaque commande porte cancelledAt / cancelReason (CLIENT | VENDEUR | ADMIN | EXPIREE) / cancelComment et canCancel. Une commande EN_ATTENTE non payée 72 h après sa création passe ANNULEE (cancelReason EXPIREE, stock restitué).

### `GET /api/orders/:id`

- **Domaine** : Commerce (boutique, vendeurs, commandes) → `commerce-service`
- **Accès** : connecté
- **Réponse** : { order: ShopOrderDTO }
- **Erreurs** : 401 Pas de session valide ; 404 Commande introuvable ou d'un autre client (pas de distinction, pour ne rien révéler)

### `POST /api/db/orders`

- **Domaine** : Commerce (boutique, vendeurs, commandes) → `commerce-service`
- **Accès** : connecté
- **Requête** : OrderDTO hérité { id?, items: CartItemDTO[], paymentMethod, shippingAddress, region } — converti en CheckoutRequestDTO (mêmes règles).
- **Réponse** : 201 { order: ShopOrderDTO } — ou 200 { order, duplicate: true } si `id` existe déjà pour ce client (idempotent)
- **Erreurs** : 400 Corps invalide → { error, fieldErrors: { champ: message } } ; 401 Pas de session valide ; 404 Produit introuvable ; 409 id déjà utilisé par un autre compte, ou stock insuffisant
- **Notes** : Compatibilité (store.placeOrder). Les nouveaux écrans utilisent POST /api/checkout/process.

### `GET /api/db/orders`

- **Domaine** : Commerce (boutique, vendeurs, commandes) → `commerce-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `commerce.commandes` : lire
- **Réponse** : { count: number, orders: ShopOrderDTO[] } (plus récentes d'abord)
- **Erreurs** : 401 Pas de session valide ; 403 Rôle insuffisant ou jeton « Voir comme » (écriture)

### `PUT /api/db/orders/:id`

- **Domaine** : Commerce (boutique, vendeurs, commandes) → `commerce-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `commerce.commandes` : modifier
- **Requête** : AdminOrderUpdateDTO { status?: EN_ATTENTE|EN_PREPARATION|EXPEDIEE|LIVREE|ANNULEE, paymentStatus?: EN_ATTENTE|SUCCES|ECHEC } (au moins un)
- **Réponse** : { order: ShopOrderDTO }
- **Erreurs** : 400 Corps invalide → { error, fieldErrors: { champ: message } } ; 401 Pas de session valide ; 403 Rôle insuffisant ou jeton « Voir comme » (écriture) ; 404 Commande introuvable
- **Notes** : Confirmation du paiement Wave / Orange Money (paymentStatus SUCCES) ; ANNULEE restitue le stock. Journalisé.

### `POST /api/db/products`

- **Domaine** : Commerce (boutique, vendeurs, commandes) → `commerce-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `commerce.produits` : creer
- **Requête** : ProductInputDTO (name, category, priceFCFA, stock obligatoires ; mainMediaUrl facultatif ; featured ; status PUBLIE|BROUILLON|SUSPENDU). Règles : name 2–160 car. ; category 2–150 ; brand ≤ 80 ; priceFCFA entier 1–100 000 000 ; stock entier 0–100 000 ; mainMediaUrl = https://…, chemin /…, data:image|video/…;base64 ou blob:, ≤ 1,5 Mo de texte ; mediaType image|video ; galleryImages ≤ 3 médias ; description ≤ 5000 (retours à la ligne permis) ; specs ≤ 20 paires (clé ≤ 60, valeur ≤ 200). Alias acceptés : title→name, price→priceFCFA, image/imageUrl→mainMediaUrl. Clés inconnues ignorées (ownerId, vendorId, id…).
- **Réponse** : 201 { product: VendorProductDTO }
- **Erreurs** : 400 Corps invalide → { error, fieldErrors: { champ: message } } ; 401 Pas de session valide ; 403 Rôle insuffisant ou jeton « Voir comme » (écriture)
- **Notes** : Produit officiel : vendorId = "sat-official", vendorName = "SEN AURA TECH".

### `PUT /api/db/products/:id`

- **Domaine** : Commerce (boutique, vendeurs, commandes) → `commerce-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `commerce.produits` : modifier
- **Requête** : ProductInputDTO partiel. Règles : name 2–160 car. ; category 2–150 ; brand ≤ 80 ; priceFCFA entier 1–100 000 000 ; stock entier 0–100 000 ; mainMediaUrl = https://…, chemin /…, data:image|video/…;base64 ou blob:, ≤ 1,5 Mo de texte ; mediaType image|video ; galleryImages ≤ 3 médias ; description ≤ 5000 (retours à la ligne permis) ; specs ≤ 20 paires (clé ≤ 60, valeur ≤ 200). Alias acceptés : title→name, price→priceFCFA, image/imageUrl→mainMediaUrl. Clés inconnues ignorées (ownerId, vendorId, id…).
- **Réponse** : { product: VendorProductDTO }
- **Erreurs** : 400 Corps invalide → { error, fieldErrors: { champ: message } } ; 401 Pas de session valide ; 403 Rôle insuffisant ou jeton « Voir comme » (écriture) ; 404 Produit introuvable
- **Notes** : L'admin peut modifier tout produit (y compris d'un vendeur) et le SUSPENDRE (masqué de la boutique, non modifiable par le vendeur).

### `DELETE /api/db/products/:id`

- **Domaine** : Commerce (boutique, vendeurs, commandes) → `commerce-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `commerce.produits` : supprimer
- **Réponse** : { id }
- **Erreurs** : 401 Pas de session valide ; 403 Rôle insuffisant ou jeton « Voir comme » (écriture) ; 404 Produit introuvable

### `POST /api/marketplace/book`

- **Domaine** : Prestations (pros, missions, réservations) → `services-service`
- **Accès** : public
- **Requête** : BookingRequestDTO { proId (A-Z a-z 0-9 _ -, ≤ 80), date AAAA-MM-JJ (aujourd'hui ou après), time HH:MM entre 07:00 et 20:00, address 5–200, description? ≤ 1000, guestName? / guestPhone? (obligatoires sans session) }
- **Réponse** : 201 { booking: MarketplaceBookingDTO, bookingId, claimToken? (réservation invitée seulement) }
- **Erreurs** : 400 Corps invalide → { error, fieldErrors: { champ: message } } ; 403 Lecture seule, ou réservation de sa propre fiche ; 404 Professionnel introuvable ; 409 Professionnel indisponible, ou même créneau déjà demandé par ce client ; 429 Sans session : 3 réservations invitées déjà envoyées avec ce téléphone en 24 h
- **Notes** : Avec session : client = compte (nom, téléphone relus côté serveur). Sans session : réservation invitée (guestName, guestPhone) et claimToken à présenter après connexion (POST /api/v1/prestations/reservations/:id/rattachement, 24 h). proName / proCategory / region / estimatedFCFA (= taux horaire × 2) relus depuis la fiche. Statut EN_ATTENTE (confirmation par le pro). Visible du client (GET /api/client/bookings, GET /api/marketplace/bookings) et du pro (GET /api/pro/bookings).

### `GET /api/marketplace/bookings`

- **Domaine** : Prestations (pros, missions, réservations) → `services-service`
- **Accès** : connecté
- **Réponse** : { bookings: MyBookingDTO[] } — `as: "CLIENT"` (clientId = sub) ou `as: "PRO"` (fiche du pro rattachée à sub)
- **Erreurs** : 401 Pas de session valide

### `POST /api/db/bookings`

- **Domaine** : Prestations (pros, missions, réservations) → `services-service`
- **Accès** : connecté
- **Requête** : BookingDTO hérité { id?, proId, date, time, address, description? } — mêmes règles que POST /api/marketplace/book
- **Réponse** : 201 { booking } — ou 200 { booking, duplicate: true } si `id` existe déjà pour ce client (idempotent)
- **Erreurs** : 400 Corps invalide → { error, fieldErrors: { champ: message } } ; 401 Pas de session valide ; 404 Professionnel introuvable ; 409 id déjà utilisé par un autre compte
- **Notes** : Compatibilité (store.addBooking). Les nouveaux écrans utilisent POST /api/marketplace/book.

### `GET /api/db/bookings`

- **Domaine** : Prestations (pros, missions, réservations) → `services-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `prestations.reservations` : lire
- **Réponse** : { count: number, bookings: MarketplaceBookingDTO[] } (plus récentes d'abord)
- **Erreurs** : 401 Pas de session valide ; 403 Rôle insuffisant ou jeton « Voir comme » (écriture)

### `POST /api/v1/commerce/commandes/:id/annulation`

- **Domaine** : Commerce (boutique, vendeurs, commandes) → `commerce-service`
- **Accès** : connecté
- **Requête** : { reason?: string (motif libre multiligne, 0 à 500 caractères, HTML refusé) } — orderCancelSchema
- **Réponse** : { order: ShopOrderDTO } — status "ANNULEE", cancelReason "CLIENT", cancelledAt, canCancel false
- **Erreurs** : 400 Motif trop long (« Le motif : 500 caractères maximum. ») → { error, fieldErrors } ; 401 Pas de session valide ; 403 Jeton « Voir comme » (lecture seule) ; 404 Commande introuvable ou d'un autre client (pas de distinction) ; 409 Paiement déjà confirmé (« Cette commande est déjà payée : contactez SEN AURA TECH pour l'annuler et être remboursé. ») ; commande en préparation, expédiée, livrée ou déjà annulée
- **Notes** : Seulement la commande du client connecté, EN_ATTENTE et dont le paiement n'est pas confirmé (canCancel). Stock de toutes les lignes restitué une fois ; paiement attendu annulé ; commission d'ambassadeur en attente annulée. Journalisé ORDER_CANCELLED_BY_CLIENT. Expiration : une commande EN_ATTENTE non payée 72 h après sa création est annulée automatiquement (cancelReason EXPIREE, stock restitué). Écart signalé : le contrat v1 ne prévoit pas encore de corps ; `reason` (comme l'annulation d'une réservation) et `cancelComment` sont proposés pour le motif facultatif du client.

### `POST /api/v1/commerce/commandes/:id/rattachement`

- **Domaine** : Commerce (boutique, vendeurs, commandes) → `commerce-service`
- **Accès** : connecté
- **Requête** : { token: string } — claimToken rendu par POST /api/checkout/process à une commande sans compte
- **Réponse** : { order: ShopOrderDTO } — la commande est désormais dans « Mes commandes » du compte connecté
- **Erreurs** : 401 Pas de session valide ; 403 Jeton « Voir comme » (lecture seule) ; 404 Commande introuvable, déjà rattachée, jeton faux ou expiré (24 h) — pas de distinction
- **Notes** : Appelée à la connexion (ou création de compte) pour chaque commande passée sans compte dans ce navigateur (jetons gardés 24 h dans localStorage, clé sat_commandes_a_rattacher). Le jeton n'est utilisable qu'une fois.

### `POST /api/courses/enroll`

- **Domaine** : Academy (formations, formateurs, certificats) → `academy-service`
- **Accès** : connecté
- **Requête** : { courseId: string }
- **Réponse** : { enrollmentId: string, enrollment: MyEnrollmentDTO, message } (201)
- **Erreurs** : 400 courseId manquant ; 401 Pas de session valide ; 403 Le formateur s'inscrit à sa propre formation, ou jeton « Voir comme » ; 404 Formation introuvable ou non publiée ; 409 Déjà inscrit à cette formation (le corps contient aussi `enrollmentId`)
- **Notes** : Crée l'inscription { userId, studentName = nom du compte, progressPercent: 0, paymentStatus: EN_ATTENTE (payante) | GRATUIT } et incrémente le compteur public de la formation. Visible ensuite dans GET /api/courses/my-enrollments (« Mes formations ») et dans GET /api/trainer/students du formateur propriétaire.

### `GET /api/courses/my-enrollments`

- **Domaine** : Academy (formations, formateurs, certificats) → `academy-service`
- **Accès** : connecté
- **Réponse** : { enrollments: MyEnrollmentDTO[], count } — du plus récent au plus ancien
- **Erreurs** : 401 Pas de session valide
- **Notes** : Uniquement les inscriptions de l'utilisateur connecté (aussi pour l'admin). Source de « Mes formations » dans l'espace client : chaque ligne embarque le résumé de la formation (titre, catégorie, niveau, formateur, bannière, durée, prix) et, s'il existe, le numéro de certificat.

### `GET /api/certificates/verify/:certificateId`

- **Domaine** : Academy (formations, formateurs, certificats) → `academy-service`
- **Accès** : public
- **Requête** : certificateId : numéro inscrit sur le certificat (ex. SAT-CERT-2026-0042), insensible à la casse
- **Réponse** : { valid: true, certificate: VerifiedCertificateDTO }
- **Erreurs** : 404 Aucun certificat délivré sous ce numéro → { valid: false, error }
- **Notes** : Ne renvoie que des informations publiques (titulaire, formation, date, mention, formateur, volume horaire). Jamais de téléphone.

### `GET /api/trainer/courses`

- **Domaine** : Academy (formations, formateurs, certificats) → `academy-service`
- **Accès** : FORMATEUR
- **Permission d'équipe** : `academy.formations` : lire
- **Réponse** : { courses: TrainerCourseDTO[] (avec enrollmentsCount), count }
- **Erreurs** : 401 Pas de session valide ; 403 Rôle insuffisant, ou jeton « Voir comme » (écriture refusée)
- **Notes** : Formateur : ses formations (publiées ET brouillons). Admin : toutes, ou celles d'un formateur avec ?ownerId=.

### `POST /api/trainer/courses`

- **Domaine** : Academy (formations, formateurs, certificats) → `academy-service`
- **Accès** : FORMATEUR
- **Requête** : CourseWriteDTO (title, duration, priceFCFA et un média principal obligatoires)
- **Réponse** : { course: TrainerCourseDTO } (201)
- **Erreurs** : 400 Validation : titre (2–160 car.), durée, frais ≥ 0 (entier), niveau parmi Débutant / Intermédiaire / Avancé / Tous niveaux, ≤ 3 supports, ≤ 40 modules, URL de média http(s) ou /chemin ; 400 Aucun média principal (bannière ou vidéo) ; 401 Pas de session valide ; 403 Rôle insuffisant, ou jeton « Voir comme » (écriture refusée) ; 403 Profil formateur non actif (en attente de validation, abonnement expiré ou suspendu), sauf admin
- **Notes** : ownerId = compte connecté (jamais lu du corps, sauf admin). Statut par défaut PUBLIE : la formation apparaît aussitôt dans GET /api/courses. Champs stockés : title, category, level, description, duration (+ durationHours déduit), priceFCFA, thumbnail/coverImage ou videoUrl, mainMediaUrl, attachmentImages (≤ 3), curriculum (modules, ≤ 40), status. instructorName = nom affiché du profil FORMATEUR du propriétaire. lessonsCount = nombre de modules.

### `PUT /api/trainer/courses/:id`

- **Domaine** : Academy (formations, formateurs, certificats) → `academy-service`
- **Accès** : FORMATEUR
- **Requête** : CourseWriteDTO partiel (seuls les champs présents sont modifiés ; status pour publier / dépublier)
- **Réponse** : { course: TrainerCourseDTO }
- **Erreurs** : 400 Validation : titre (2–160 car.), durée, frais ≥ 0 (entier), niveau parmi Débutant / Intermédiaire / Avancé / Tous niveaux, ≤ 3 supports, ≤ 40 modules, URL de média http(s) ou /chemin ; 401 Pas de session valide ; 403 Rôle insuffisant, ou jeton « Voir comme » (écriture refusée) ; 403 La formation (ou l'inscription) appartient à un autre formateur ; 403 Passage en PUBLIE : Profil formateur non actif (en attente de validation, abonnement expiré ou suspendu), sauf admin ; 404 Formation introuvable ; 409 Formation archivée : plus modifiable ni publiable

### `DELETE /api/trainer/courses/:id`

- **Domaine** : Academy (formations, formateurs, certificats) → `academy-service`
- **Accès** : FORMATEUR
- **Réponse** : { id, archived? } — archived: true si la formation avait des inscrits (archivée au lieu d'être supprimée)
- **Erreurs** : 401 Pas de session valide ; 403 Rôle insuffisant, ou jeton « Voir comme » (écriture refusée) ; 403 La formation (ou l'inscription) appartient à un autre formateur ; 404 Formation introuvable
- **Notes** : Sans inscription : suppression définitive. Avec au moins une inscription : archivage (hors catalogue et listes, les inscrits gardent la salle de classe et leurs certificats) ; plus de 409.

### `PUT /api/trainer/courses/:id/whatsapp-group`

- **Domaine** : Academy (formations, formateurs, certificats) → `academy-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `academy.groupes_whatsapp` : modifier
- **Requête** : { whatsappGroupUrl: string (URL WhatsApp HTTPS ou chaîne vide pour retirer le lien) }
- **Réponse** : { course: TrainerCourseDTO }
- **Erreurs** : 400 Lien d'invitation WhatsApp absent ou invalide ; 401 Pas de session valide ; 403 Rôle insuffisant, ou jeton « Voir comme » (écriture refusée) ; 403 La formation (ou l'inscription) appartient à un autre formateur ; 404 Formation introuvable ; 409 Formation archivée : plus modifiable ni publiable
- **Notes** : Permission academy.groupes_whatsapp:modifier, indépendante de academy.formations:modifier. Un formateur ne peut modifier que le lien de ses propres formations ; un membre d'équipe reste limité au périmètre accordé.

### `GET /api/trainer/students`

- **Domaine** : Academy (formations, formateurs, certificats) → `academy-service`
- **Accès** : FORMATEUR
- **Permission d'équipe** : `academy.inscriptions` : lire
- **Requête** : ?courseId= (facultatif, doit être une formation du formateur)
- **Réponse** : { enrollments: TrainerEnrollmentDTO[], count }
- **Erreurs** : 401 Pas de session valide ; 403 Rôle insuffisant, ou jeton « Voir comme » (écriture refusée) ; 403 La formation (ou l'inscription) appartient à un autre formateur
- **Notes** : Inscriptions aux formations du formateur connecté uniquement (admin : toutes). Téléphone de l'apprenant inclus pour le suivi pédagogique.

### `PUT /api/trainer/enrollments/:id`

- **Domaine** : Academy (formations, formateurs, certificats) → `academy-service`
- **Accès** : FORMATEUR
- **Requête** : { progressPercent: entier 0–100 }
- **Réponse** : { enrollment: TrainerEnrollmentDTO }
- **Erreurs** : 400 Progression hors 0–100 ; 401 Pas de session valide ; 403 Rôle insuffisant, ou jeton « Voir comme » (écriture refusée) ; 403 La formation (ou l'inscription) appartient à un autre formateur ; 404 Inscription introuvable ; 409 Certificat déjà délivré : progression figée

### `POST /api/trainer/enrollments/:id/certificate`

- **Domaine** : Academy (formations, formateurs, certificats) → `academy-service`
- **Accès** : FORMATEUR
- **Requête** : { mention?: string (≤ 80 car., ex. « Mention Bien ») }
- **Réponse** : { certificate: VerifiedCertificateDTO, enrollment: TrainerEnrollmentDTO } (201)
- **Erreurs** : 401 Pas de session valide ; 403 Rôle insuffisant, ou jeton « Voir comme » (écriture refusée) ; 403 La formation (ou l'inscription) appartient à un autre formateur ; 404 Inscription introuvable ; 409 Formation non terminée (progression < 100 %) ou certificat déjà délivré
- **Notes** : Attribue un numéro unique SAT-CERT-<année>-<NNNN>, journalisé (auditLog). Le certificat devient aussitôt vérifiable via GET /api/certificates/verify/:id.

### `POST /api/trainer/enrollments/:id/certificate/revoke`

- **Domaine** : Academy (formations, formateurs, certificats) → `academy-service`
- **Accès** : FORMATEUR
- **Requête** : { resetProgress?: boolean } (défaut false)
- **Réponse** : { enrollment: TrainerEnrollmentDTO }
- **Erreurs** : 401 Pas de session valide ; 403 Rôle insuffisant, ou jeton « Voir comme » (écriture refusée) ; 403 La formation (ou l'inscription) appartient à un autre formateur ; 404 Inscription ou certificat introuvable ; 409 Certificat déjà révoqué
- **Notes** : Admin ou formateur propriétaire. Invalide la vérification publique et retire le PDF des listes apprenant ; conserve l'historique de délivrance et de révocation. resetProgress=true remet la progression à zéro et archive les anciennes tentatives pour permettre à l'apprenant de recommencer.

### `GET /api/trainer/profile`

- **Domaine** : Academy (formations, formateurs, certificats) → `academy-service`
- **Accès** : FORMATEUR
- **Réponse** : { profile: TrainerProfileDTO }
- **Erreurs** : 401 Pas de session valide ; 403 Rôle insuffisant, ou jeton « Voir comme » (écriture refusée) ; 404 Aucun profil FORMATEUR pour ce compte

### `PUT /api/trainer/profile`

- **Domaine** : Academy (formations, formateurs, certificats) → `academy-service`
- **Accès** : FORMATEUR
- **Requête** : TrainerProfileDTO partiel (sans status)
- **Réponse** : { profile: TrainerProfileDTO }
- **Erreurs** : 400 Nom affiché < 2 car., tarif horaire négatif, > 20 certifications ; 401 Pas de session valide ; 403 Rôle insuffisant, ou jeton « Voir comme » (écriture refusée) ; 404 Aucun profil FORMATEUR
- **Notes** : Met à jour le profil FORMATEUR (GET /api/profiles le reflète) ; le nouveau nom affiché est repris sur les fiches de SES formations.

### `GET /api/trainer/earnings`

- **Domaine** : Academy (formations, formateurs, certificats) → `academy-service`
- **Accès** : FORMATEUR
- **Réponse** : { earnings: TrainerEarningsDTO }
- **Erreurs** : 401 Pas de session valide ; 403 Rôle insuffisant, ou jeton « Voir comme » (écriture refusée)
- **Notes** : Calculé sur les inscriptions PAYE de SES formations × part formateur (70 %). Les inscriptions EN_ATTENTE ne sont pas disponibles.

### `POST /api/trainer/payouts/request`

- **Domaine** : Academy (formations, formateurs, certificats) → `academy-service`
- **Accès** : FORMATEUR
- **Requête** : { amountFCFA: entier ≥ 5 000, method: WAVE | ORANGE_MONEY | VIREMENT, phone: string }
- **Réponse** : { payout: TrainerPayoutDTO } (201) — statut EN_ATTENTE jusqu'au traitement par l'admin
- **Erreurs** : 400 Montant < 5 000, supérieur au solde disponible, moyen ou téléphone invalide ; 401 Pas de session valide ; 403 Rôle insuffisant, ou jeton « Voir comme » (écriture refusée) ; 409 Deux demandes simultanées sur le même solde (« Une autre opération est en cours… »)
- **Notes** : Façade : RETRAIT_DEMANDE au journal des honoraires, puis ReversementDemande → paiements crée le Reversement (seule vérité des retraits).

### `POST /api/courses`

- **Domaine** : Academy (formations, formateurs, certificats) → `academy-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `academy.formations` : creer
- **Requête** : CourseWriteDTO (+ ownerId facultatif : compte formateur ; sinon formation « SEN AURA Academy »). Média principal facultatif.
- **Réponse** : { course: TrainerCourseDTO } (201)
- **Erreurs** : 400 Validation : titre (2–160 car.), durée, frais ≥ 0 (entier), niveau parmi Débutant / Intermédiaire / Avancé / Tous niveaux, ≤ 3 supports, ≤ 40 modules, URL de média http(s) ou /chemin ; 401 Pas de session valide ; 403 Rôle insuffisant, ou jeton « Voir comme » (écriture refusée) ; 404 ownerId inconnu
- **Notes** : Statut par défaut BROUILLON côté admin. Champs stockés : title, category, level, description, duration (+ durationHours déduit), priceFCFA, thumbnail/coverImage ou videoUrl, mainMediaUrl, attachmentImages (≤ 3), curriculum (modules, ≤ 40), status. instructorName = nom affiché du profil FORMATEUR du propriétaire. lessonsCount = nombre de modules.

### `PUT /api/courses/:id`

- **Domaine** : Academy (formations, formateurs, certificats) → `academy-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `academy.formations` : modifier
- **Requête** : CourseWriteDTO partiel (ex. { status: "PUBLIE" } pour publier)
- **Réponse** : { course: TrainerCourseDTO }
- **Erreurs** : 400 Validation : titre (2–160 car.), durée, frais ≥ 0 (entier), niveau parmi Débutant / Intermédiaire / Avancé / Tous niveaux, ≤ 3 supports, ≤ 40 modules, URL de média http(s) ou /chemin ; 401 Pas de session valide ; 403 Rôle insuffisant, ou jeton « Voir comme » (écriture refusée) ; 404 Formation introuvable ; 409 Formation archivée : plus modifiable ni publiable

### `DELETE /api/courses/:id`

- **Domaine** : Academy (formations, formateurs, certificats) → `academy-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `academy.formations` : supprimer
- **Réponse** : { id, archived? } — archived: true si la formation avait des inscrits (archivée, plus de 409)
- **Erreurs** : 401 Pas de session valide ; 403 Rôle insuffisant, ou jeton « Voir comme » (écriture refusée) ; 404 Formation introuvable

### `GET /api/client/quotes`

- **Domaine** : Prestations (pros, missions, réservations) → `services-service`
- **Accès** : connecté
- **Requête** : Aucun paramètre (l'utilisateur est celui du jeton)
- **Réponse** : { quotes: QuoteRequestDTO[] } (plus récents d'abord)
- **Erreurs** : 401 Pas de session valide
- **Notes** : Devis dont userId = utilisateur du jeton. La décision sur une proposition passe par PUT /api/quotes/:id/decision (domaine devis).

### `GET /api/client/orders`

- **Domaine** : Prestations (pros, missions, réservations) → `services-service`
- **Accès** : connecté
- **Requête** : Aucun paramètre (l'utilisateur est celui du jeton)
- **Réponse** : { orders: ClientOrderDTO[] } (plus récentes d'abord)
- **Erreurs** : 401 Pas de session valide
- **Notes** : Commandes dont userId = utilisateur du jeton, avec toutes leurs lignes (multi-vendeurs) et le statut logistique.

### `GET /api/client/bookings`

- **Domaine** : Prestations (pros, missions, réservations) → `services-service`
- **Accès** : connecté
- **Requête** : Aucun paramètre (l'utilisateur est celui du jeton)
- **Réponse** : { bookings: BookingDTO[] } (plus récentes d'abord)
- **Erreurs** : 401 Pas de session valide
- **Notes** : Réservations de techniciens dont clientId = utilisateur du jeton.

### `GET /api/client/courses`

- **Domaine** : Prestations (pros, missions, réservations) → `services-service`
- **Accès** : connecté
- **Requête** : Aucun paramètre (l'utilisateur est celui du jeton)
- **Réponse** : { courses: ClientCourseDTO[] } — fiche formation + { enrollmentId, progressPercent, certificateId?, enrolledAt }
- **Erreurs** : 401 Pas de session valide
- **Notes** : Formations auxquelles l'utilisateur du jeton est inscrit (inscriptions dont userId = lui).

### `GET /api/client/tickets`

- **Domaine** : Prestations (pros, missions, réservations) → `services-service`
- **Accès** : connecté
- **Requête** : Aucun paramètre (l'utilisateur est celui du jeton)
- **Réponse** : { tickets: ClientTicketDTO[] } (plus récents d'abord)
- **Erreurs** : 401 Pas de session valide
- **Notes** : Tickets de support dont userId = utilisateur du jeton. Création : POST /api/tickets (domaine support), corps validé par ticketCreateSchema (contract/domains/quotes.ts) ; l'espace client propose les catégories CLIENT_TICKET_CATEGORIES.

### `GET /api/client/stats`

- **Domaine** : Prestations (pros, missions, réservations) → `services-service`
- **Accès** : connecté
- **Requête** : Aucun paramètre (l'utilisateur est celui du jeton)
- **Réponse** : { stats: ClientStatsDTO }
- **Erreurs** : 401 Pas de session valide
- **Notes** : Compteurs calculés sur les seules données de l'utilisateur du jeton (aucun chiffre inventé).

### `GET /api/pro/profile`

- **Domaine** : Prestations (pros, missions, réservations) → `services-service`
- **Accès** : PROFESSIONAL
- **Réponse** : { profile: ProProfileDTO }
- **Erreurs** : 401 Pas de session valide ; 403 Rôle autre que PROFESSIONAL
- **Notes** : Fiche du compte connecté (providers.userId = lui). Sans fiche enregistrée : profil construit depuis le compte et le profil Prestataire (`exists: false`). Seule route /api/pro/* ouverte à un prestataire en attente de validation (lecture).

### `POST /api/pro/profile`

- **Domaine** : Prestations (pros, missions, réservations) → `services-service`
- **Accès** : PROFESSIONAL
- **Requête** : proProfileSchema (création) / proProfileUpdateSchema (fiche existante) : fullName texte 2–120 ; category texte 2–80 issu des catégories actives ; region texte 2–60 ; phone numéro sénégalais 9 chiffres (70/71/75/76/77/78/33, +221 facultatif, rendu « +221 XX XXX XX XX ») ; avatar URL de média téléversé (https://, /…, data: ou blob:) ; hourlyRateFCFA facultatif, entier 500–1 000 000 ; serviceOffers ≤ 10 hors archive, avec tarif HOURLY/FIXED/FROM/QUOTE, 5 photos et 1 vidéo maximum par offre ; skills ≤ 20 textes de 1–60 ; bio texte ≤ 5000 ; coverageAreas ≤ 30 textes de 1–60 ; isOnline / available booléen. Textes : HTML/scripts, caractères de contrôle et séquences d'injection SQL refusés.
- **Réponse** : { profile: ProProfileDTO }
- **Erreurs** : 400 Corps invalide selon le schéma : { error, fieldErrors: { <champ>: message } } ; 401 Pas de session valide ; 403 Rôle autre que PROFESSIONAL, ou profil Prestataire non validé (« en attente ») ; 403 Jeton « Voir comme » (lecture seule)
- **Notes** : Crée ou met à jour (upsert) la fiche Marketplace du compte connecté. rating, reviewsCount, verified, completedJobs, id et userId sont gérés par la plateforme et ignorés s'ils sont envoyés. La fiche publique (GET /api/catalog…) reflète immédiatement les changements.

### `PUT /api/pro/profile`

- **Domaine** : Prestations (pros, missions, réservations) → `services-service`
- **Accès** : PROFESSIONAL
- **Requête** : proProfileUpdateSchema (mêmes règles que POST, tous les champs facultatifs) — ex. { isOnline: false } ou { coverageAreas: [...] }
- **Réponse** : { profile: ProProfileDTO }
- **Erreurs** : 400 Corps invalide : { error, fieldErrors } ; 401 Pas de session valide ; 403 Rôle autre que PROFESSIONAL, ou profil Prestataire non validé (« en attente ») ; 403 Jeton « Voir comme » (lecture seule) ; 404 Aucune fiche enregistrée (utiliser POST)
- **Notes** : Mise à jour partielle (interrupteur de disponibilité, zones…). Mêmes champs ignorés que POST.

### `POST /api/db/providers/sync`

- **Domaine** : Prestations (pros, missions, réservations) → `services-service`
- **Accès** : PROFESSIONAL
- **Requête** : { provider: { id?, ...champs de proProfileSchema } } — mêmes règles que POST /api/pro/profile
- **Réponse** : { provider: ProProfileDTO }
- **Erreurs** : 400 Corps sans `provider` ou champ invalide ; 401 Pas de session valide ; 403 provider.id d'une autre fiche que la sienne (sauf admin), rôle, profil en attente, ou lecture seule ; 404 Admin : fiche provider.id introuvable
- **Notes** : Héritage de l'ancien backend : équivalent à POST /api/pro/profile, restreint à SA fiche. L'admin peut synchroniser une fiche existante en donnant provider.id. Le frontend n'en a plus besoin (POST /api/pro/profile suffit).

### `GET /api/pro/missions`

- **Domaine** : Prestations (pros, missions, réservations) → `services-service`
- **Accès** : PROFESSIONAL
- **Permission d'équipe** : `prestations.missions` : lire
- **Réponse** : { missions: ProMissionDTO[] }
- **Erreurs** : 401 Pas de session valide ; 403 Rôle autre que PROFESSIONAL, ou profil Prestataire non validé (« en attente »)
- **Notes** : Missions ouvertes (non assignées, statut DISPONIBLE) de SA spécialité + missions qui lui sont adressées ou assignées (tous statuts). Le téléphone du client n'est communiqué qu'au prestataire assigné après acceptation. Admin : toutes les missions.

### `POST /api/pro/missions/:id/accept`

- **Domaine** : Prestations (pros, missions, réservations) → `services-service`
- **Accès** : PROFESSIONAL
- **Requête** : Aucun corps requis
- **Réponse** : { mission: ProMissionDTO } (statut ACCEPTEE, assignée au prestataire)
- **Erreurs** : 401 Pas de session valide ; 403 Rôle autre que PROFESSIONAL, ou profil Prestataire non validé (« en attente ») ; 403 Mission adressée à un autre prestataire, ou hors de sa spécialité ; 404 Mission introuvable ; 409 Mission déjà acceptée (par lui ou un autre), terminée ou annulée
- **Notes** : Premier arrivé, premier servi : une mission ouverte n'est assignée qu'une fois.

### `PUT /api/pro/missions/:id/status`

- **Domaine** : Prestations (pros, missions, réservations) → `services-service`
- **Accès** : PROFESSIONAL
- **Requête** : proMissionStatusSchema : status ∈ EN_ROUTE | SUR_SITE | TRAVAUX_EN_COURS | TERMINEE ; technicianReport texte ≤ 3000 (HTML refusé) ; completionPhoto URL de média téléversé (POST /api/upload, dossier sen_aura_pro_missions)
- **Réponse** : { mission: ProMissionDTO }
- **Erreurs** : 400 Corps invalide selon le schéma : { error, fieldErrors } ; 401 Pas de session valide ; 403 Rôle autre que PROFESSIONAL, ou profil Prestataire non validé (« en attente ») ; 403 Mission non assignée à ce prestataire ; 404 Mission introuvable ; 409 Étape hors séquence ACCEPTEE → EN_ROUTE → SUR_SITE → TRAVAUX_EN_COURS → TERMINEE, ou mission close
- **Notes** : Prestataire assigné uniquement. TERMINEE enregistre completedAt, crédite la rémunération dans ses gains et incrémente completedJobs.

### `GET /api/pro/stats`

- **Domaine** : Prestations (pros, missions, réservations) → `services-service`
- **Accès** : PROFESSIONAL
- **Réponse** : { stats: ProStatsDTO }
- **Erreurs** : 401 Pas de session valide ; 403 Rôle autre que PROFESSIONAL, ou profil Prestataire non validé (« en attente »)
- **Notes** : Compteurs du seul prestataire connecté.

### `GET /api/pro/earnings`

- **Domaine** : Prestations (pros, missions, réservations) → `services-service`
- **Accès** : PROFESSIONAL
- **Réponse** : { earnings: ProEarningsDTO, payoutHistory: ProPayoutDTO[] }
- **Erreurs** : 401 Pas de session valide ; 403 Rôle autre que PROFESSIONAL, ou profil Prestataire non validé (« en attente »)
- **Notes** : Gains = missions TERMINEE du prestataire ; solde disponible = gains − retraits (hors rejetés).

### `POST /api/pro/payouts/request`

- **Domaine** : Prestations (pros, missions, réservations) → `services-service`
- **Accès** : PROFESSIONAL
- **Requête** : proPayoutSchema : amountFCFA entier 5 000–5 000 000 ; paymentMethod ∈ WAVE | ORANGE_MONEY | FREE_MONEY ; phone numéro sénégalais 9 chiffres (+221 facultatif)
- **Réponse** : 201 { payout: ProPayoutDTO (EN_ATTENTE), earnings: ProEarningsDTO }
- **Erreurs** : 400 Corps invalide selon le schéma : { error, fieldErrors } ; 400 Montant supérieur au solde disponible : { error, fieldErrors: { amountFCFA }, availableBalanceFCFA } ; 401 Pas de session valide ; 403 Rôle autre que PROFESSIONAL, ou profil Prestataire non validé (« en attente ») ; 403 Jeton « Voir comme » (lecture seule)
- **Notes** : Plafonné au solde disponible calculé par le serveur. Traitement (PAYE / REJETE) par l'admin.

### `GET /api/pro/bookings`

- **Domaine** : Prestations (pros, missions, réservations) → `services-service`
- **Accès** : PROFESSIONAL
- **Réponse** : { bookings: BookingDTO[] }
- **Erreurs** : 401 Pas de session valide ; 403 Rôle autre que PROFESSIONAL, ou profil Prestataire non validé (« en attente »)
- **Notes** : Réservations Marketplace adressées à SA fiche (bookings.proId = id de sa fiche prestataire).

### `PUT /api/pro/bookings/:id/status`

- **Domaine** : Prestations (pros, missions, réservations) → `services-service`
- **Accès** : PROFESSIONAL
- **Requête** : proBookingStatusSchema : { status ∈ CONFIRMEE | EN_COURS | TERMINEE | ANNULEE }
- **Réponse** : { booking: MarketplaceBookingDTO }
- **Erreurs** : 400 Corps invalide : { error, fieldErrors } ; 401 Pas de session valide ; 403 Rôle autre que PROFESSIONAL, ou profil Prestataire non validé (« en attente ») ; 403 Réservation adressée à un autre prestataire ; 403 Jeton « Voir comme » (lecture seule) ; 404 Réservation introuvable ; 409 Transition refusée : EN_ATTENTE → CONFIRMEE | ANNULEE ; CONFIRMEE → EN_COURS | ANNULEE ; EN_COURS → TERMINEE
- **Notes** : Le pro réservé (bookings.proId = sa fiche) accepte (CONFIRMEE) ou refuse (ANNULEE) une demande EN_ATTENTE reçue via la Marketplace, puis en déclare l'avancement. Lecture des réservations : GET /api/marketplace/bookings (domaine boutique, `as: "PRO"`).

### `GET /api/pro/portfolio`

- **Domaine** : Prestations (pros, missions, réservations) → `services-service`
- **Accès** : connecté
- **Permission d'équipe** : `prestations.prestataires` : lire
- **Requête** : ?proId= (facultatif : id de compte ou id de fiche prestataire)
- **Réponse** : { portfolio: PortfolioItemDTO[] }
- **Erreurs** : 401 Pas de session valide ; 403 Sans proId : rôle autre que PROFESSIONAL ou profil en attente ; 404 proId inconnu
- **Notes** : Sans proId (ou proId = soi) : toutes SES réalisations, masquées comprises. Avec le proId d'un autre prestataire : ses réalisations visibles uniquement (l'admin voit aussi les masquées).

### `POST /api/pro/portfolio`

- **Domaine** : Prestations (pros, missions, réservations) → `services-service`
- **Accès** : PROFESSIONAL
- **Requête** : portfolioSchema : title texte 3–120 ; location texte 2–120 ; description texte ≤ 2000 ; specialty ≤ 80 ; estimatedCostFCFA entier 0–100 000 000 (vide = sur devis) ; executionTime, guaranteePeriod ≤ 60 ; mainMediaUrl requis et galleryImages (≤ 3) : URL de médias téléversés via POST /api/upload (dossiers sen_aura_pro_portfolio / sen_aura_pro_gallery) ; mainMediaType image | video ; isActive booléen. HTML/scripts et séquences d'injection SQL refusés.
- **Réponse** : 201 { portfolio: PortfolioItemDTO }
- **Erreurs** : 400 Corps invalide selon le schéma : { error, fieldErrors } ; 401 Pas de session valide ; 403 Rôle autre que PROFESSIONAL, ou profil Prestataire non validé (« en attente ») ; 403 Jeton « Voir comme » (lecture seule) ; 409 Limite de 30 réalisations atteinte
- **Notes** : proId / proName éventuellement envoyés sont ignorés : la réalisation appartient au compte du jeton.

### `PUT /api/pro/portfolio/:id`

- **Domaine** : Prestations (pros, missions, réservations) → `services-service`
- **Accès** : PROFESSIONAL
- **Requête** : portfolioUpdateSchema (mêmes règles, champs facultatifs) — ex. { isActive: false } pour masquer
- **Réponse** : { portfolio: PortfolioItemDTO }
- **Erreurs** : 400 Corps invalide : { error, fieldErrors } ; 401 Pas de session valide ; 403 Rôle autre que PROFESSIONAL, ou profil Prestataire non validé (« en attente ») ; 403 Réalisation d'un autre prestataire ; 403 Jeton « Voir comme » (lecture seule) ; 404 Réalisation introuvable

### `DELETE /api/pro/portfolio/:id`

- **Domaine** : Prestations (pros, missions, réservations) → `services-service`
- **Accès** : PROFESSIONAL
- **Réponse** : { deletedId }
- **Erreurs** : 401 Pas de session valide ; 403 Rôle autre que PROFESSIONAL, ou profil Prestataire non validé (« en attente ») ; 403 Réalisation d'un autre prestataire ; 403 Jeton « Voir comme » (lecture seule) ; 404 Réalisation introuvable

### `POST /api/ambassadors/apply`

- **Domaine** : Programme ambassadeurs → `ambassadors-service`
- **Accès** : public
- **Requête** : ambassadorApplySchema : { fullName (lettres/espaces/'/-, 2–80), email (≤160), phone (8–15 chiffres, + facultatif), country (2–60), city (2–80), profession (2–120), experience (10–3000), skills?: ≤15 × 1–40 car., contactDomains: 1–12 × ≤60, socialNetworks?: Record<≤20, ≤300>, motivation (20–3000), cvUrl? / linkedinUrl? / portfolioUrl? / githubUrl? / avatarUrl? (https://, ≤500) } — textes sans HTML/script ni séquence SQL, caractères de contrôle retirés
- **Réponse** : { application: AmbassadorApplicationDTO (status EN_ATTENTE, sans matricule), message }
- **Erreurs** : 400 Champ invalide : corps { error, fieldErrors: { champ: message } } ; 409 Une candidature EN_ATTENTE / VALIDE / SUSPENDU existe déjà pour ce téléphone ou cet email
- **Notes** : Route ouverte. Si une session est présente, la candidature est rattachée au compte (userId). status, ambassadorCode et userId du corps sont ignorés.

### `GET /api/ambassadors/applications`

- **Domaine** : Programme ambassadeurs → `ambassadors-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `ambassadeurs.candidatures` : lire
- **Réponse** : { applications: AmbassadorApplicationDTO[] } (plus récentes d'abord ; inclut validatedAt et le matricule des validées)
- **Erreurs** : 401 Pas de session valide ; 403 Réservé à l'administration, ou jeton « Voir comme » (écriture)

### `POST /api/ambassadors/applications/:id/status`

- **Domaine** : Programme ambassadeurs → `ambassadors-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `ambassadeurs.candidatures` : valider
- **Requête** : applicationDecisionSchema : { status: 'VALIDE' | 'REFUSE' | 'COMPLEMENT_DEMANDE' | 'SUSPENDU', ambassadorCode? (A-Z 0-9 -, 4–24, majuscules), tier?: BRONZE|SILVER|GOLD|ELITE, commissionRatePercent? (entier 1–100), feedbackNotes? (≤1000 ; ≥5 obligatoire pour REFUSE / SUSPENDU) }
- **Réponse** : { application: AmbassadorApplicationDTO, message }
- **Erreurs** : 400 Statut inconnu, matricule mal formé (lettres, chiffres, tirets ; 4–24), taux hors 1–100, motif de refus/suspension manquant ; 401 Pas de session valide ; 403 Réservé à l'administration, ou jeton « Voir comme » (écriture) ; 404 Candidature introuvable ; 409 Matricule déjà attribué à un autre ambassadeur, ou transition interdite (ex. refuser un ambassadeur validé : utiliser SUSPENDU) ; 409 AmbassadeurArchive — VALIDE sur un ambassadeur archivé (compte supprimé) : « Cet ambassadeur a supprimé son compte : il ne peut plus être réactivé. »
- **Notes** : VALIDE : attribue le matricule (fourni, sinon le suivant SAT-AMB-NNNN), le palier et le taux ; rattache le compte par téléphone puis email ; une réactivation (SUSPENDU → VALIDE) conserve le matricule. SUSPENDU (depuis VALIDE) : la carte et le QR code s'affichent « inactif » à la vérification et l'espace est fermé. Journalisé (auditLog).

### `DELETE /api/ambassadors/applications/:id`

- **Domaine** : Programme ambassadeurs → `ambassadors-service`
- **Accès** : ADMIN
- **Requête** : { confirmationPin: 4 chiffres }
- **Réponse** : { message } — candidature déplacée dans la corbeille, restauration possible
- **Erreurs** : 401 Pas de session valide ; 403 Réservé à l'administration, ou jeton « Voir comme » (écriture) ; 404 Candidature introuvable

### `POST /api/v1/ambassadeurs/moi/candidature/complement`

- **Domaine** : Programme ambassadeurs → `ambassadors-service`
- **Accès** : connecté
- **Requête** : ambassadorComplementSchema : { complementMessage (5–2000), experience? (10–3000), motivation? (20–3000), skills?: ≤15 × 1–40 car., cvUrl? / linkedinUrl? / portfolioUrl? / githubUrl? / avatarUrl? (https://, ≤500) } — les champs facultatifs remplacent ceux du dépôt
- **Réponse** : { application: AmbassadorApplicationDTO (status EN_ATTENTE), message: « Complément envoyé : votre candidature est de nouveau en cours d'étude. » }
- **Erreurs** : 400 Champ invalide : corps { error, fieldErrors: { champ: message } } ; 401 Pas de session valide ; 403 Jeton « Voir comme » (écriture) ; 404 Aucune candidature d'ambassadeur n'est associée à votre compte. ; 409 Aucun complément n'est demandé sur votre candidature. (candidature qui n'est pas COMPLEMENT_DEMANDE)
- **Notes** : CompleterCandidature : COMPLEMENT_DEMANDE → EN_ATTENTE, la candidature retourne dans la file de l'admin. Candidature du compte (userId, sinon même téléphone). Journalisé (ambassador.application.complement).

### `GET /api/ambassadors/me`

- **Domaine** : Programme ambassadeurs → `ambassadors-service`
- **Accès** : connecté
- **Réponse** : { ambassador: AmbassadorMeDTO }
- **Erreurs** : 401 Pas de session valide ; 404 Pas (encore) ambassadeur validé : corps { error, applicationStatus: statut de la candidature | null }
- **Notes** : Lu par l'espace ambassadeur pour obtenir SON matricule (et construire son lien / QR code).

### `PUT /api/v1/ambassadeurs/moi/photo`

- **Domaine** : Programme ambassadeurs → `ambassadors-service`
- **Accès** : connecté
- **Requête** : { photoUrl: string | null } — adresse commençant par https://res.cloudinary.com/ (photo recadrée, déposée dans sen_aura_avatars) ; null ou vide retire la photo
- **Réponse** : { ambassador: AmbassadorMeDTO } — même forme que GET /api/ambassadors/me (photoUrl à jour)
- **Erreurs** : 400 fieldErrors.photoUrl = « La photo doit être envoyée depuis le site (adresse Cloudinary). » ; 401 Pas de session valide ; 403 Jeton « Voir comme » (écriture), ou compte qui n'est pas ambassadeur (NonAmbassadeur) ; 404 Matricule suspendu
- **Notes** : Bouton « Ajouter / Changer ma photo » de la carte (espace ambassadeur → Mon profil) : la photo recadrée est d'abord envoyée sur Cloudinary, puis son adresse est enregistrée ici. Elle s'affiche au recto, sur la fiche (GET /api/ambassadors/me) et sur la carte publique vérifiée.

### `GET /api/ambassadors/directory`

- **Domaine** : Programme ambassadeurs → `ambassadors-service`
- **Accès** : public
- **Réponse** : { ambassadors: AmbassadorPublicCardDTO[] } — ambassadeurs actifs (48 au plus), les plus anciens d'abord
- **Notes** : Page « Partenaires & écosystème » (section Nos ambassadeurs). Mêmes champs publics que la carte vérifiée : jamais téléphone ni e-mail.

### `GET /api/ambassadors/verify/:code`

- **Domaine** : Programme ambassadeurs → `ambassadors-service`
- **Accès** : public
- **Requête** : matricule (matriculeSchema : A-Z 0-9 -, 4–24, insensible à la casse ; formulaire ambassadorVerifySchema)
- **Réponse** : { ambassador: AmbassadorPublicCardDTO } — nom, initiales/photo, ville, matricule, actif ; jamais téléphone ni email
- **Erreurs** : 404 Aucun ambassadeur pour ce matricule (« Ambassadeur introuvable »)
- **Notes** : Anti-fraude : ouvert par le QR code / lien `/ambassadeurs?amb=<MATRICULE>` (ancien format /?tab=ambassadeur&amb= accepté). Matricule insensible à la casse. Un ambassadeur suspendu renvoie 200 avec active=false (carte « inactif »). Le frontend appelle aussi cette route quand un visiteur arrive sur n'importe quelle page avec `?amb=` : il ne mémorise le parrain (stockage « sat_referrer », 30 jours) que si active=true.

### `GET /api/ambassadors/prospects/:ambassadorCode`

- **Domaine** : Programme ambassadeurs → `ambassadors-service`
- **Accès** : connecté
- **Réponse** : { prospects: AmbassadorProspectDTO[] }
- **Erreurs** : 401 Pas de session valide ; 403 Compte sans candidature d'ambassadeur VALIDE rattachée, ou jeton « Voir comme » (écriture) ; 403 Matricule de l'URL différent de celui de la session (non admin)
- **Notes** : Session + candidature VALIDE rattachée au compte (l'admin passe toujours). Le matricule est celui de la session. Admin : filtre par matricule.

### `GET /api/ambassadors/prospects`

- **Domaine** : Programme ambassadeurs → `ambassadors-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `ambassadeurs.prospects` : lire
- **Requête** : query ?ambassadorCode= (facultatif)
- **Réponse** : { prospects: AmbassadorProspectDTO[] }
- **Erreurs** : 401 Pas de session valide ; 403 Réservé à l'administration, ou jeton « Voir comme » (écriture)

### `POST /api/ambassadors/prospects`

- **Domaine** : Programme ambassadeurs → `ambassadors-service`
- **Accès** : connecté
- **Requête** : prospectCreateSchema : { companyName (2–120), contactName (nom, 2–80), phone (sénégalais 70/71/75/76/77/78/33 + 7 chiffres), email?, sector (2–60), city (2–80), clientNeed (5–2000), estimatedBudgetFCFA? (entier 0–5 Md), source? (2–60), notes? (≤2000) } ; admin : adminProspectCreateSchema = + ambassadorCode (matricule d'un ambassadeur VALIDE)
- **Réponse** : { prospect: AmbassadorProspectDTO (status NOUVEAU, id SAT-P-…), message }
- **Erreurs** : 400 Champs invalides ; admin sans ambassadorCode valide ; 401 Pas de session valide ; 403 Compte sans candidature d'ambassadeur VALIDE rattachée, ou jeton « Voir comme » (écriture) ; 409 Prospect déjà enregistré (même téléphone ou même entreprise) : corps AmbassadorProspectConflictDTO
- **Notes** : Session + candidature VALIDE rattachée au compte (l'admin passe toujours). Le matricule est celui de la session. Le prospect est horodaté et attribué au matricule de la session (identifiants du corps ignorés pour un ambassadeur).

### `PUT /api/ambassadors/prospects/:id`

- **Domaine** : Programme ambassadeurs → `ambassadors-service`
- **Accès** : connecté
- **Requête** : prospectUpdateSchema (prospectCreateSchema partiel). Modifiables : contactName, phone, email, sector, city, clientNeed, estimatedBudgetFCFA, notes (companyName : admin uniquement)
- **Réponse** : { prospect: AmbassadorProspectDTO, message }
- **Erreurs** : 401 Pas de session valide ; 403 Compte sans candidature d'ambassadeur VALIDE rattachée, ou jeton « Voir comme » (écriture) ; 403 Prospect d'un autre ambassadeur ; 404 Prospect introuvable ; 400 Valeur invalide
- **Notes** : Session + candidature VALIDE rattachée au compte (l'admin passe toujours). Le matricule est celui de la session. Statut, matricule et montants signés ne sont jamais modifiables par cette route.

### `DELETE /api/ambassadors/prospects/:id`

- **Domaine** : Programme ambassadeurs → `ambassadors-service`
- **Accès** : connecté
- **Réponse** : { message }
- **Erreurs** : 401 Pas de session valide ; 403 Compte sans candidature d'ambassadeur VALIDE rattachée, ou jeton « Voir comme » (écriture) ; 403 Prospect d'un autre ambassadeur ; 404 Prospect introuvable ; 409 Projet signé ou payé (commission liée) : suppression refusée
- **Notes** : Session + candidature VALIDE rattachée au compte (l'admin passe toujours). Le matricule est celui de la session.

### `PUT /api/ambassadors/prospects/:id/status`

- **Domaine** : Programme ambassadeurs → `ambassadors-service`
- **Accès** : connecté
- **Requête** : prospectStatusSchema : { status: NOUVEAU|CONTACTE|PROPOSITION_ENVOYEE|NEGOCIATION|PROJET_SIGNE|PAYE|PERDU, signedAmountFCFA? (entier ≥1), commissionRatePercent? (entier 1–100) } (montant/taux : admin, formulaire signDealSchema)
- **Réponse** : { prospect: AmbassadorProspectDTO, commission?: AmbassadorCommissionDTO, message }
- **Erreurs** : 400 Statut inconnu, montant/taux invalide ; 401 Pas de session valide ; 403 Compte sans candidature d'ambassadeur VALIDE rattachée, ou jeton « Voir comme » (écriture) ; 403 Prospect d'un autre ambassadeur ; PROJET_SIGNE / PAYE demandé par un non-admin ; prospect déjà signé/payé modifié par un non-admin ; 404 Prospect introuvable ; 409 CommissionAcquise — montant signé ou taux envoyé alors que la commission du prospect est déjà acquise (COMMISSION_VALIDEE) : « Cette commission est déjà acquise : son montant ne peut plus être modifié (passez par une correction du journal des gains). »
- **Notes** : Ambassadeur : ses prospects, étapes commerciales uniquement. Admin : PROJET_SIGNE crée (ou met à jour) la commission du prospect en EN_ATTENTE_PAIEMENT_CLIENT (montant = signedAmountFCFA sinon budget estimé ; taux = commissionRatePercent sinon celui de l'ambassadeur) ; PAYE la passe en COMMISSION_VALIDEE ; PERDU l'annule (ANNULEE).

### `GET /api/ambassadors/commissions/:ambassadorCode`

- **Domaine** : Programme ambassadeurs → `ambassadors-service`
- **Accès** : connecté
- **Réponse** : { commissions: AmbassadorCommissionDTO[], payouts: AmbassadorPayoutDTO[], summary: AmbassadorCommissionSummaryDTO }
- **Erreurs** : 401 Pas de session valide ; 403 Compte sans candidature d'ambassadeur VALIDE rattachée, ou jeton « Voir comme » (écriture) ; 403 Matricule de l'URL différent de celui de la session (non admin)
- **Notes** : Session + candidature VALIDE rattachée au compte (l'admin passe toujours). Le matricule est celui de la session. Inclut l'historique de SES retraits.

### `GET /api/ambassadors/commissions`

- **Domaine** : Programme ambassadeurs → `ambassadors-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `ambassadeurs.commissions` : lire
- **Réponse** : { commissions: AmbassadorCommissionDTO[] }
- **Erreurs** : 401 Pas de session valide ; 403 Réservé à l'administration, ou jeton « Voir comme » (écriture)

### `POST /api/ambassadors/payouts/request`

- **Domaine** : Programme ambassadeurs → `ambassadors-service`
- **Accès** : connecté
- **Requête** : payoutRequestSchema : { amountFCFA (entier 5 000–100 M), payoutMethod: 'WAVE' | 'ORANGE_MONEY' | 'VIREMENT', payoutPhone (numéro sénégalais pour WAVE/OM ; IBAN/RIB 10–40 lettres/chiffres pour VIREMENT) }
- **Réponse** : { payout: AmbassadorPayoutDTO (EN_ATTENTE), summary: AmbassadorCommissionSummaryDTO, message }
- **Erreurs** : 400 Montant invalide, inférieur à 5 000 FCFA ou SUPÉRIEUR au solde disponible ; moyen ou numéro invalide ; 401 Pas de session valide ; 403 Compte sans candidature d'ambassadeur VALIDE rattachée, ou jeton « Voir comme » (écriture) ; 409 Portefeuille modifié en même temps (« Votre solde vient de changer. Réessayez. »)
- **Notes** : Session + candidature VALIDE rattachée au compte (l'admin passe toujours). Le matricule est celui de la session. Plafond : solde disponible (commissions acquises − retraits versés − retraits en attente).

### `GET /api/ambassadors/payouts`

- **Domaine** : Programme ambassadeurs → `ambassadors-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `ambassadeurs.retraits` : lire
- **Réponse** : { payouts: AmbassadorPayoutDTO[] }
- **Erreurs** : 401 Pas de session valide ; 403 Réservé à l'administration, ou jeton « Voir comme » (écriture)

### `POST /api/ambassadors/payouts/:id/process`

- **Domaine** : Programme ambassadeurs → `ambassadors-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `ambassadeurs.retraits` : valider
- **Requête** : payoutProcessSchema : { decision?: 'PAYE' (défaut) | 'REJETE', transactionRef (obligatoire si PAYE : 4–60, lettres/chiffres . _ / -, unique), notes? (≤1000 ; ≥5 obligatoire si REJETE) }
- **Réponse** : { payout: AmbassadorPayoutDTO, message }
- **Erreurs** : 400 Référence de transaction manquante (PAYE) ou motif manquant (REJETE) ; 401 Pas de session valide ; 403 Réservé à l'administration, ou jeton « Voir comme » (écriture) ; 404 Demande de retrait introuvable ; 409 Demande déjà traitée, ou référence de transaction déjà utilisée pour un autre versement ; 409 Demande pas encore reçue par paiements (DemandeNonTransmise)
- **Notes** : Façade de TraiterReversement (paiements) : une seule décision possible par demande, quelle que soit la route. La plateforme n'envoie pas l'argent : l'admin enregistre la référence du versement effectué. Un rejet libère le montant dans le solde. Journalisé.

### `GET /api/ambassadors/leaderboard`

- **Domaine** : Programme ambassadeurs → `ambassadors-service`
- **Accès** : connecté
- **Réponse** : { leaderboard: AmbassadorLeaderboardRowDTO[] } — ambassadeurs ACTIFS uniquement, sans coordonnées
- **Erreurs** : 401 Pas de session valide ; 403 Compte sans candidature d'ambassadeur VALIDE rattachée, ou jeton « Voir comme » (écriture)
- **Notes** : Classement par commissions acquises puis projets signés.

### `GET /api/ambassadors/stats`

- **Domaine** : Programme ambassadeurs → `ambassadors-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `ambassadeurs.commissions` : lire
- **Réponse** : { stats: AmbassadorStatsDTO }
- **Erreurs** : 401 Pas de session valide ; 403 Réservé à l'administration, ou jeton « Voir comme » (écriture)

### `GET /api/db/users`

- **Domaine** : Identité & accès → `identity-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `identite.comptes` : lire
- **Requête** : ?role=<UserRole>&q=<texte ≤ 60> (facultatifs)
- **Réponse** : { users: AdminUserDTO[] } — du plus récent au plus ancien, sans empreinte de PIN
- **Erreurs** : 401 Pas de session valide ; 403 Rôle autre qu'ADMIN (dont jeton « Voir comme »)

### `POST /api/admin/users`

- **Domaine** : Identité & accès → `identity-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `identite.comptes` : creer
- **Requête** : adminUserCreateSchema { fullName: lettres/espaces/'/- 2–80, phone: n° sénégalais 9 chiffres (70/71/75/76/77/78/33), email?: e-mail ≤ 160, role: CLIENT|PROFESSIONAL|FORMATEUR|VENDEUR|AMBASSADOR|ADMIN, region?: texte 2–60 sans HTML/SQL }
- **Réponse** : 201 { user: AdminUserDTO, initialPin: string } — PIN initial (4 chiffres non triviaux) généré par le serveur, affiché une seule fois
- **Erreurs** : 400 Corps invalide → { error, fieldErrors } (mêmes règles que le formulaire) ; 401 Pas de session valide ; 403 Rôle autre qu'ADMIN (dont jeton « Voir comme ») ; 409 Téléphone ou e-mail déjà utilisé
- **Notes** : Un rôle pro créé par l'admin est validé d'office (proApproved, profil ACTIVE « Attribué par l'administration »).

### `PUT /api/admin/users/:id`

- **Domaine** : Identité & accès → `identity-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `identite.comptes` : modifier
- **Requête** : adminUserUpdateSchema { role?, fullName?, email?, region? } (au moins un champ ; mêmes formats qu'à la création)
- **Réponse** : { user: AdminUserDTO }
- **Erreurs** : 400 Corps invalide → { error, fieldErrors } (mêmes règles que le formulaire) ; 401 Pas de session valide ; 403 Rôle autre qu'ADMIN (dont jeton « Voir comme ») ; 403 Changement de rôle de son propre compte, ou retrait du dernier admin ; 404 Cible introuvable ; 409 E-mail déjà utilisé
- **Notes** : Passage à un rôle pro (PROFESSIONAL/VENDEUR/FORMATEUR) : compte validé (proApproved, proStatus ACTIF_ABONNE) et profil du rôle créé/activé. Passage à CLIENT : statut pro effacé (les profils restent). Journalisé USER_ROLE_CHANGED / USER_UPDATED_BY_ADMIN. Un changement de rôle incrémente la sessionVersion du compte : ses sessions ouvertes sont fermées (401).

### `DELETE /api/admin/users/:id`

- **Domaine** : Identité & accès → `identity-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `identite.comptes` : supprimer
- **Requête** : { confirmationPin: 4 chiffres }
- **Réponse** : { success:true } — compte et profils placés dans la corbeille ; restaurables par l'admin
- **Erreurs** : 401 Pas de session valide ; 403 Rôle autre qu'ADMIN (dont jeton « Voir comme ») ; 403 Son propre compte, ou dernier admin ; 404 Cible introuvable
- **Notes** : Déplace le compte et ses profils métier dans la corbeille après vérification du PIN admin. Le compte n'est plus connectable. La suppression définitive et la restauration se font depuis la corbeille.

### `PUT /api/admin/users/:phone/status`

- **Domaine** : Identité & accès → `identity-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `identite.comptes` : modifier
- **Requête** : :phone = 9 chiffres ; adminUserStatusSchema { status: ACTIVE|PENDING|SUSPENDED }
- **Réponse** : { user: AdminUserDTO }
- **Erreurs** : 400 Corps invalide → { error, fieldErrors } (mêmes règles que le formulaire) ; 401 Pas de session valide ; 403 Rôle autre qu'ADMIN (dont jeton « Voir comme ») ; 403 Son propre compte ; 404 Cible introuvable
- **Notes** : ACTIVE : réactive le compte et, pour un rôle pro, le valide (proApproved, ACTIF_ABONNE, profil + abonnement ACTIVE). PENDING : remet un compte pro en attente. SUSPENDED : plus aucune connexion ni session valide (sessionVersion incrémentée : une réactivation ne rouvre pas les anciennes sessions).

### `POST /api/admin/users/reset-pin`

- **Domaine** : Identité & accès → `identity-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `identite.comptes` : modifier
- **Requête** : adminResetPinSchema { phone: n° sénégalais, newPin?: 4 chiffres non triviaux (sinon généré) }
- **Réponse** : { account: AccountDTO, newPin: string }
- **Erreurs** : 400 Corps invalide → { error, fieldErrors } (mêmes règles que le formulaire) ; 401 Pas de session valide ; 403 Rôle autre qu'ADMIN (dont jeton « Voir comme ») ; 404 Aucun compte pour ce numéro
- **Notes** : Débloque aussi le compte (compteur d'échecs remis à zéro). Journalisé PIN_RESET_BY_ADMIN sans le PIN. Révoque les sessions ouvertes du compte (sessionVersion incrémentée).

### `POST /api/v1/identite/admin/comptes/:id/rattachements`

- **Domaine** : Identité & accès → `identity-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `identite.comptes` : modifier
- **Réponse** : { user: AdminUserDTO, message: string } — compte inchangé ; message « Dossiers en cours de rattachement … »
- **Erreurs** : 401 Pas de session valide ; 403 Rôle autre qu'ADMIN (dont jeton « Voir comme ») ; 403 Membre de l'équipe (non ADMIN) visant un compte ADMIN ; 404 Compte introuvable ou anonymisé
- **Notes** : Bouton « Relier ses dossiers » (Comptes & rôles) : candidature et ambassadeur, fiche partenaire et devis déposés sans compte avec ce téléphone ou cet e-mail sont reliés au compte en quelques secondes. Jamais automatique à l'inscription (le numéro n'y est pas vérifié) : l'admin le fait après avoir vérifié l'identité.

### `GET /api/admin/profiles`

- **Domaine** : Identité & accès → `identity-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `identite.profils` : lire
- **Réponse** : { profiles: AdminProfileDTO[] } — en attente d'abord, puis du plus récent au plus ancien
- **Erreurs** : 401 Pas de session valide ; 403 Rôle autre qu'ADMIN (dont jeton « Voir comme »)

### `PUT /api/admin/profiles/:id/status`

- **Domaine** : Identité & accès → `identity-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `identite.profils` : valider
- **Requête** : adminProfileStatusSchema { status: ACTIVE|PENDING|SUSPENDED }
- **Réponse** : { profile: AdminProfileDTO, user: AdminUserDTO }
- **Erreurs** : 400 Corps invalide → { error, fieldErrors } (mêmes règles que le formulaire) ; 401 Pas de session valide ; 403 Rôle autre qu'ADMIN (dont jeton « Voir comme ») ; 404 Cible introuvable ; 409 Profil archivé (supprimé par l'admin ou compte anonymisé)
- **Notes** : ACTIVE : profil ACTIVE + dernier abonnement PENDING_PAYMENT/SUSPENDED → ACTIVE (échéance +30 j) ; si c'est le rôle principal du compte : proApproved=true, proStatus=ACTIF_ABONNE (l'espace est utilisable dès la connexion suivante) ; un prestataire activé reçoit une fiche marketplace (non certifiée) s'il n'en a pas. SUSPENDED : abonnement SUSPENDED, rôle principal → SUSPENDU. PENDING : retour en attente (PENDING_PAYMENT, EN_ATTENTE).

### `DELETE /api/admin/profiles/:id`

- **Domaine** : Identité & accès → `identity-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `identite.profils` : supprimer
- **Requête** : { confirmationPin: 4 chiffres }
- **Réponse** : {} — profil et abonnements déplacés dans la corbeille
- **Erreurs** : 401 Pas de session valide ; 403 Rôle autre qu'ADMIN (dont jeton « Voir comme ») ; 404 Cible introuvable
- **Notes** : Déplace le profil et ses abonnements dans la corbeille après confirmation PIN ; le compte est conservé.

### `POST /api/v1/identite/admin/comptes/pin-confirmation`

- **Domaine** : Identité & accès → `identity-service`
- **Accès** : ADMIN
- **Requête** : { currentPin: 4 chiffres, newPin: 4 chiffres distinct du PIN de connexion }
- **Réponse** : { message }
- **Erreurs** : 400 Corps invalide → { error, fieldErrors } (mêmes règles que le formulaire) ; 401 Pas de session valide ; 403 Rôle autre qu'ADMIN (dont jeton « Voir comme »)

### `GET /api/admin/trash/ambassadors`

- **Domaine** : non répertorié
- **Accès** : ADMIN
- **Réponse** : { items: { id, entityType: AMBASSADOR, entityId, label, deletedBy, deletedAt }[] }
- **Erreurs** : 401 Pas de session valide ; 403 Rôle autre qu'ADMIN (dont jeton « Voir comme »)

### `POST /api/admin/trash/ambassadors/:id/restore`

- **Domaine** : non répertorié
- **Accès** : ADMIN
- **Réponse** : { message } — candidature restaurée
- **Erreurs** : 401 Pas de session valide ; 403 Rôle autre qu'ADMIN (dont jeton « Voir comme ») ; 404 Cible introuvable

### `GET /api/admin/trash`

- **Domaine** : non répertorié
- **Accès** : ADMIN
- **Réponse** : { items: { id, entityType, entityId, label, deletedBy, deletedAt }[] }
- **Erreurs** : 401 Pas de session valide ; 403 Rôle autre qu'ADMIN (dont jeton « Voir comme »)

### `POST /api/admin/trash/:id/restore`

- **Domaine** : non répertorié
- **Accès** : ADMIN
- **Réponse** : { message } — compte restauré
- **Erreurs** : 401 Pas de session valide ; 403 Rôle autre qu'ADMIN (dont jeton « Voir comme ») ; 404 Cible introuvable ; 409 Conflit d'identifiant ou élément déjà restauré

### `DELETE /api/admin/trash/:id`

- **Domaine** : non répertorié
- **Accès** : ADMIN
- **Requête** : { confirmationPin: 4 chiffres }
- **Réponse** : { message } — compte anonymisé définitivement, historiques conservés
- **Erreurs** : 400 Corps invalide → { error, fieldErrors } (mêmes règles que le formulaire) ; 401 Pas de session valide ; 403 Rôle autre qu'ADMIN (dont jeton « Voir comme ») ; 404 Cible introuvable

### `POST /api/admin/trash/bulk-purge`

- **Domaine** : non répertorié
- **Accès** : ADMIN
- **Requête** : { items: [{ entityType: USER | COURSE, id }], confirmationPin: 4 chiffres }
- **Réponse** : { succeeded: [{ entityType, id }], failed: [{ entityType, id, error }] } — les comptes sont anonymisés ; la purge physique des formations dépend du réglage super-administrateur et de l’absence de références
- **Erreurs** : 400 Corps invalide → { error, fieldErrors } (mêmes règles que le formulaire) ; 401 Pas de session valide ; 403 Rôle autre qu'ADMIN (dont jeton « Voir comme »)

### `GET /api/admin/security/settings`

- **Domaine** : Identité & accès → `identity-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `plateforme.securite` : lire
- **Réponse** : { settings: SecuritySettingsDTO }
- **Erreurs** : 401 Pas de session valide ; 403 Rôle autre qu'ADMIN (dont jeton « Voir comme »)

### `POST /api/admin/security/settings`

- **Domaine** : Identité & accès → `identity-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `plateforme.securite` : modifier
- **Requête** : securitySettingsSchema { maxAttempts: entier 1–20, lockDurationMinutes: entier 1–1440, purgeCoursesEnabled: booléen }
- **Réponse** : { settings: SecuritySettingsDTO }
- **Erreurs** : 400 Corps invalide → { error, fieldErrors } (mêmes règles que le formulaire) ; 401 Pas de session valide ; 403 Rôle autre qu'ADMIN (dont jeton « Voir comme »)
- **Notes** : Appliqué par le backend au verrouillage du compte après des échecs de PIN.

### `GET /api/admin/security/blocked-ips`

- **Domaine** : Identité & accès → `identity-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `plateforme.securite` : lire
- **Réponse** : { blockedIps: BlockedIpDTO[] } — entrées expirées exclues
- **Erreurs** : 401 Pas de session valide ; 403 Rôle autre qu'ADMIN (dont jeton « Voir comme »)

### `POST /api/admin/security/unblock`

- **Domaine** : Identité & accès → `identity-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `plateforme.securite` : modifier
- **Requête** : unblockIpSchema { ip: IPv4 ou IPv6 }
- **Réponse** : {}
- **Erreurs** : 400 Corps invalide → { error, fieldErrors } (mêmes règles que le formulaire) ; 401 Pas de session valide ; 403 Rôle autre qu'ADMIN (dont jeton « Voir comme ») ; 404 Adresse absente de la liste

### `PUT /api/admin/providers/:id/verify`

- **Domaine** : Prestations (pros, missions, réservations) → `services-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `prestations.prestataires` : valider
- **Requête** : providerVerifySchema { verified: boolean }
- **Réponse** : { provider: ProfessionalDTO }
- **Erreurs** : 400 Corps invalide → { error, fieldErrors } (mêmes règles que le formulaire) ; 401 Pas de session valide ; 403 Rôle autre qu'ADMIN (dont jeton « Voir comme ») ; 404 Cible introuvable
- **Notes** : Certification d'un prestataire de la marketplace (badge « Certifié »). Journalisé.

### `GET /api/admin/academy/enrollments`

- **Domaine** : Academy (formations, formateurs, certificats) → `academy-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `academy.inscriptions` : lire
- **Requête** : ?status=EN_ATTENTE|PAYE|GRATUIT|ALL (EN_ATTENTE par défaut) — academyListQuerySchema
- **Réponse** : { enrollments: AdminEnrollmentDTO[] } — avec formation, formateur, montant (prix de la formation)
- **Erreurs** : 400 Corps invalide → { error, fieldErrors } (mêmes règles que le formulaire) ; 401 Pas de session valide ; 403 Rôle autre qu'ADMIN (dont jeton « Voir comme »)

### `POST /api/admin/academy/enrollments/:id/decision`

- **Domaine** : Academy (formations, formateurs, certificats) → `academy-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `academy.inscriptions` : valider
- **Requête** : enrollmentDecisionSchema { decision: VALIDER|REFUSER }
- **Réponse** : { enrollment: AdminEnrollmentDTO | null } (null si refusée : l'inscription est supprimée)
- **Erreurs** : 400 Corps invalide → { error, fieldErrors } (mêmes règles que le formulaire) ; 401 Pas de session valide ; 403 Rôle autre qu'ADMIN (dont jeton « Voir comme ») ; 404 Cible introuvable ; 409 Inscription déjà payée ou gratuite
- **Notes** : Seul moyen de passer une inscription payante EN_ATTENTE → PAYE (paiement Wave / Orange Money constaté). Les honoraires du formateur ne comptent que les inscriptions PAYE. Journalisé ENROLLMENT_PAID / ENROLLMENT_REFUSED.

### `GET /api/admin/academy/payouts`

- **Domaine** : Academy (formations, formateurs, certificats) → `academy-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `academy.reversements` : lire
- **Requête** : ?status=EN_ATTENTE|PAYE|REJETE|ALL (EN_ATTENTE par défaut) — academyListQuerySchema
- **Réponse** : { payouts: AdminTrainerPayoutDTO[] } — demandes de retrait des formateurs (collection trainerPayouts)
- **Erreurs** : 400 Corps invalide → { error, fieldErrors } (mêmes règles que le formulaire) ; 401 Pas de session valide ; 403 Rôle autre qu'ADMIN (dont jeton « Voir comme »)

### `POST /api/admin/academy/payouts/:id/process`

- **Domaine** : Academy (formations, formateurs, certificats) → `academy-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `academy.reversements` : valider
- **Requête** : trainerPayoutProcessSchema { decision: PAYE|REJETE, transactionRef (obligatoire si PAYE : 4–60, unique), note? (≤ 200 ; ≥ 5 si REJETE) }
- **Réponse** : { payout: AdminTrainerPayoutDTO }
- **Erreurs** : 400 Corps invalide → { error, fieldErrors } (mêmes règles que le formulaire) ; 401 Pas de session valide ; 403 Rôle autre qu'ADMIN (dont jeton « Voir comme ») ; 404 Cible introuvable ; 409 Demande déjà traitée (par cette route ou par paiements), ou référence déjà utilisée ; 409 Demande pas encore arrivée dans la file des paiements (DemandeNonTransmise)
- **Notes** : Façade de TraiterReversement (paiements) : une seule décision possible par demande, quelle que soit la route. EN_ATTENTE → PAYE (versement effectué) ou REJETE (le montant redevient disponible au formateur). Journalisé PAYOUT_PAID / PAYOUT_REJECTED.

### `GET /api/admin/audit-log`

- **Domaine** : Identité & accès → `identity-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `plateforme.journal` : lire
- **Requête** : auditQuerySchema ?limit=1–500 (100 par défaut)&action=CODE_ACTION&actorId=<compte> (activité d'une personne)
- **Réponse** : { entries: AuditEntryDTO[] } — du plus récent au plus ancien ; `teamRole` = rôle d'équipe au titre duquel un membre a agi
- **Erreurs** : 400 Corps invalide → { error, fieldErrors } (mêmes règles que le formulaire) ; 401 Pas de session valide ; 403 Rôle autre qu'ADMIN (dont jeton « Voir comme »)

### `GET /api/admin/spaces`

- **Domaine** : Identité & accès → `identity-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `plateforme.espaces` : lire
- **Réponse** : { spaces: SpaceEntryDTO[] } — Client, Prestataire Pro, Vendeur, Formateur, Ambassadeur, Partenaire ; pour chacun les comptes qui l'ouvrent (comptes TEST d'abord, puis comptes réels ; jamais un admin)
- **Erreurs** : 401 Pas de session valide ; 403 Rôle autre qu'ADMIN (dont jeton « Voir comme »)
- **Notes** : Alimente « Parcourir les espaces » : chaque entrée s'ouvre via POST /api/admin/view-as/:userId.

### `POST /api/admin/view-as/:userId`

- **Domaine** : Identité & accès → `identity-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `identite.consultations` : creer
- **Requête** : :userId = id du compte à consulter (pathIdSchema)
- **Réponse** : ViewAsSessionDTO { account, activeProfile, readOnly: true, impersonatedBy, expiresAt } + cookie httpOnly sat_consultation (lecture seule, 15 min)
- **Erreurs** : 400 Son propre compte ; 401 Pas de session valide ; 403 Rôle autre qu'ADMIN (dont jeton « Voir comme ») ; 403 Compte cible administrateur ; 404 Cible introuvable ; 409 Compte cible suspendu
- **Notes** : Ne touche PAS au cookie sat_session de l'admin ; aucun jeton dans la réponse. Journalisé VIEW_AS_START (cible, rôle). Tant qu'il est valable, sat_consultation est prioritaire : il ne donne accès qu'aux lectures de l'espace de la cible ; toute écriture → 403 « Mode consultation ». Le navigateur relit ensuite l'état par GET /api/auth/session.

### `POST /api/admin/view-as/stop`

- **Domaine** : Identité & accès → `identity-service`
- **Accès** : connecté
- **Requête** : Cookie httpOnly sat_consultation (envoyé par le navigateur)
- **Réponse** : ViewAsStopDTO { account (admin) } + cookie sat_consultation effacé (sat_session inchangé)
- **Erreurs** : 400 Aucune consultation « Voir comme » en cours (« Aucune consultation en cours. ») ; 401 Pas de session valide ; 403 L'admin d'origine n'est plus admin ou est suspendu
- **Notes** : Autorisé en lecture seule. Journalisé VIEW_AS_STOP. Le navigateur relit ensuite l'état par GET /api/auth/session (session admin) ; si la consultation avait déjà expiré, il fait de même.

### `GET /api/v1/plateforme/admin/erreurs`

- **Domaine** : Identité & accès → `identity-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `plateforme.erreurs` : lire
- **Requête** : ?periode=24h | 7j | 14j (24h par défaut)
- **Réponse** : { configured: boolean, issues: SiteIssueDTO[] } — problèmes non résolus vus pendant la période, du plus récent au plus ancien (50 au plus) ; configured: false (issues vide) tant que SENTRY_API_TOKEN manque sur le serveur
- **Erreurs** : 400 Période invalide : 24h, 7j ou 14j. (fieldErrors.periode) ; 401 Pas de session valide ; 403 Rôle autre qu'ADMIN (dont jeton « Voir comme ») ; 503 Sentry refuse le jeton du serveur, ne connaît pas le projet, ou ne répond pas (10 s)
- **Notes** : Onglet « Erreurs » de l'administration. Le serveur appelle l'API REST de Sentry avec son jeton (jamais renvoyé) ; variables du serveur : SENTRY_API_TOKEN (obligatoire), SENTRY_ORG, SENTRY_PROJECT, SENTRY_API_URL (facultatives).

### `GET /api/reviews/pending`

- **Domaine** : Avis clients & fiabilité → `reviews-service`
- **Accès** : connecté
- **Réponse** : { items: ReviewableItemDTO[] } — interventions / réservations terminées, commandes livrées, formations suivies à ≥ 50 %, pas encore notées
- **Erreurs** : 401 Pas de session valide

### `GET /api/reviews/mine`

- **Domaine** : Avis clients & fiabilité → `reviews-service`
- **Accès** : connecté
- **Réponse** : { reviews: ReviewDTO[] } — avis donnés par le compte connecté
- **Erreurs** : 401 Pas de session valide

### `POST /api/reviews`

- **Domaine** : Avis clients & fiabilité → `reviews-service`
- **Accès** : connecté
- **Requête** : reviewCreateSchema { subjectType, subjectId, rating 1–5, criteria?, comment? (600 car. max, sans HTML) }
- **Réponse** : { review: ReviewDTO } (201)
- **Erreurs** : 400 Requête invalide : `{ error, fieldErrors }` (un message par champ) ; 401 Pas de session valide ; 403 L'élément n'appartient pas au client connecté ; 404 Élément introuvable ; 409 Déjà noté, ou pas encore terminé (règle checkReviewable du domaine avis)
- **Notes** : Recalcule la note publique du professionnel (fiche marketplace : rating, reviewsCount ; formation : rating).

### `GET /api/reviews/received`

- **Domaine** : Avis clients & fiabilité → `reviews-service`
- **Accès** : PROFESSIONAL, VENDEUR, FORMATEUR
- **Réponse** : { reviews: ReviewDTO[] (publiés), summary: ReliabilitySummaryDTO }
- **Erreurs** : 401 Pas de session valide ; 403 Rôle insuffisant ou jeton « Voir comme » (écriture)

### `GET /api/admin/reliability`

- **Domaine** : Avis clients & fiabilité → `reviews-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `avis.fiabilite` : lire
- **Réponse** : { rows: ReliabilityRowDTO[] } — du moins fiable au plus fiable
- **Erreurs** : 401 Pas de session valide ; 403 Rôle insuffisant ou jeton « Voir comme » (écriture)

### `GET /api/admin/reviews`

- **Domaine** : Avis clients & fiabilité → `reviews-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `avis.avis` : lire
- **Requête** : ?userId= (professionnel noté)
- **Réponse** : { reviews: ReviewDTO[] } — avis masqués compris
- **Erreurs** : 401 Pas de session valide ; 403 Rôle insuffisant ou jeton « Voir comme » (écriture)

### `PUT /api/admin/reviews/:id/status`

- **Domaine** : Avis clients & fiabilité → `reviews-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `avis.avis` : valider
- **Requête** : adminReviewStatusSchema { status: PUBLIE | MASQUE }
- **Réponse** : { review: ReviewDTO }
- **Erreurs** : 400 Requête invalide : `{ error, fieldErrors }` (un message par champ) ; 401 Pas de session valide ; 403 Rôle insuffisant ou jeton « Voir comme » (écriture) ; 404 Avis introuvable
- **Notes** : Un avis masqué ne compte plus dans la note publique ni dans l'indice de fiabilité.

### `GET /api/trainer/courses/:id/classroom`

- **Domaine** : Academy (formations, formateurs, certificats) → `academy-service`
- **Accès** : FORMATEUR
- **Réponse** : { classroom: TrainerClassroomDTO } — quiz avec bonnes réponses
- **Erreurs** : 401 Pas de session valide ; 403 Formation d'un autre formateur, apprenant non inscrit / non payé, ou jeton « Voir comme » ; 404 Formation, séance, devoir ou rendu introuvable

### `PUT /api/trainer/courses/:id/modules`

- **Domaine** : Academy (formations, formateurs, certificats) → `academy-service`
- **Accès** : FORMATEUR
- **Requête** : modulesSaveSchema { modules: [{ id?, title, published?, opensAt?, lessons: [{ id?, title, type, url?, content?, durationMin?, resources[] }] }] } — remplace la structure
- **Réponse** : { modules: CourseModuleDTO[] } (identifiants attribués aux nouveaux éléments)
- **Erreurs** : 400 Requête invalide : `{ error, fieldErrors }` (un message par champ) ; 401 Pas de session valide ; 403 Formation d'un autre formateur, apprenant non inscrit / non payé, ou jeton « Voir comme » ; 404 Formation, séance, devoir ou rendu introuvable ; 409 Formation archivée : plus modifiable (FormationArchiveeFigee)
- **Notes** : Les modules brouillons restent visibles au formateur/admin seulement. Un module publié avec opensAt futur reste inaccessible jusqu'à cette date. Les progressions des apprenants sont recalculées.

### `POST /api/trainer/courses/:id/sessions`

- **Domaine** : Academy (formations, formateurs, certificats) → `academy-service`
- **Accès** : FORMATEUR
- **Requête** : sessionCreateSchema { title, startsAt (futur), durationMin 15–480, link (Meet/Zoom/Jitsi/Teams, https), notes? }
- **Réponse** : { session: LiveSessionDTO } (201)
- **Erreurs** : 400 Requête invalide : `{ error, fieldErrors }` (un message par champ) ; 401 Pas de session valide ; 403 Formation d'un autre formateur, apprenant non inscrit / non payé, ou jeton « Voir comme » ; 404 Formation, séance, devoir ou rendu introuvable ; 409 Formation archivée : plus modifiable (FormationArchiveeFigee)

### `DELETE /api/trainer/sessions/:id`

- **Domaine** : Academy (formations, formateurs, certificats) → `academy-service`
- **Accès** : FORMATEUR
- **Réponse** : { id }
- **Erreurs** : 401 Pas de session valide ; 403 Formation d'un autre formateur, apprenant non inscrit / non payé, ou jeton « Voir comme » ; 404 Formation, séance, devoir ou rendu introuvable

### `POST /api/trainer/courses/:id/assignments`

- **Domaine** : Academy (formations, formateurs, certificats) → `academy-service`
- **Accès** : FORMATEUR
- **Requête** : assignmentCreateSchema { kind DEVOIR|EXERCICE|QUIZ, title, instructions, moduleId?, dueAt?, maxScore 1–100 (20), questions[] (quiz) }
- **Réponse** : { assignment: AssignmentDTO } (201)
- **Erreurs** : 400 Requête invalide : `{ error, fieldErrors }` (un message par champ) ; 401 Pas de session valide ; 403 Formation d'un autre formateur, apprenant non inscrit / non payé, ou jeton « Voir comme » ; 404 Formation, séance, devoir ou rendu introuvable

### `DELETE /api/trainer/assignments/:id`

- **Domaine** : Academy (formations, formateurs, certificats) → `academy-service`
- **Accès** : FORMATEUR
- **Réponse** : { id }
- **Erreurs** : 401 Pas de session valide ; 403 Formation d'un autre formateur, apprenant non inscrit / non payé, ou jeton « Voir comme » ; 404 Formation, séance, devoir ou rendu introuvable ; 409 Des apprenants ont déjà rendu ce travail

### `GET /api/trainer/courses/:id/submissions`

- **Domaine** : Academy (formations, formateurs, certificats) → `academy-service`
- **Accès** : FORMATEUR
- **Réponse** : { submissions: SubmissionDTO[] } — rendus des apprenants de la formation
- **Erreurs** : 401 Pas de session valide ; 403 Formation d'un autre formateur, apprenant non inscrit / non payé, ou jeton « Voir comme » ; 404 Formation, séance, devoir ou rendu introuvable

### `PUT /api/trainer/submissions/:id/grade`

- **Domaine** : Academy (formations, formateurs, certificats) → `academy-service`
- **Accès** : FORMATEUR
- **Requête** : gradeSchema { score (0–barème), feedback? }
- **Réponse** : { submission: SubmissionDTO }
- **Erreurs** : 400 Requête invalide : `{ error, fieldErrors }` (un message par champ) ; 401 Pas de session valide ; 403 Formation d'un autre formateur, apprenant non inscrit / non payé, ou jeton « Voir comme » ; 404 Formation, séance, devoir ou rendu introuvable

### `GET /api/trainer/enrollments/:id/file`

- **Domaine** : Academy (formations, formateurs, certificats) → `academy-service`
- **Accès** : FORMATEUR
- **Réponse** : { file: StudentFileDTO }
- **Erreurs** : 401 Pas de session valide ; 403 Formation d'un autre formateur, apprenant non inscrit / non payé, ou jeton « Voir comme » ; 404 Formation, séance, devoir ou rendu introuvable
- **Notes** : Téléphone et e-mail uniquement pour un apprenant de SES formations.

### `GET /api/classroom/:courseId`

- **Domaine** : Academy (formations, formateurs, certificats) → `academy-service`
- **Accès** : connecté
- **Réponse** : { classroom: ClassroomDTO } — modules publiés ouverts seulement ; canParticipate=false avant startAt
- **Erreurs** : 401 Pas de session valide ; 403 Formation d'un autre formateur, apprenant non inscrit / non payé, ou jeton « Voir comme » ; 404 Formation, séance, devoir ou rendu introuvable

### `POST /api/classroom/:courseId/lessons/:lessonId/complete`

- **Domaine** : Academy (formations, formateurs, certificats) → `academy-service`
- **Accès** : connecté
- **Réponse** : { progressPercent, completedLessonIds, certificateId? }
- **Erreurs** : 401 Pas de session valide ; 403 Formation d'un autre formateur, apprenant non inscrit / non payé, ou jeton « Voir comme » ; 404 Formation, séance, devoir ou rendu introuvable ; 409 Formation pas encore commencée
- **Notes** : Les leçons ne sont lisibles qu'après ouverture du module. Avant startAt, le contenu ouvert reste en lecture seule. Les modules brouillons et programmés ne sont pas exposés à l'apprenant.

### `POST /api/classroom/assignments/:id/submit`

- **Domaine** : Academy (formations, formateurs, certificats) → `academy-service`
- **Accès** : connecté
- **Requête** : submissionSchema { answerText?, link? (https), quizAnswers? }
- **Réponse** : { submission: SubmissionDTO } (201) — quiz corrigé immédiatement (seuil de réussite Academy)
- **Erreurs** : 400 Requête invalide : `{ error, fieldErrors }` (un message par champ) ; 401 Pas de session valide ; 403 Formation d'un autre formateur, apprenant non inscrit / non payé, ou jeton « Voir comme » ; 404 Formation, séance, devoir ou rendu introuvable ; 409 Formation pas encore commencée, quiz déjà passé, ou travail déjà corrigé

### `GET /api/v1/techniques/admin/integrations`

- **Domaine** : Contenu du site & médias → `content-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `techniques.integrations` : lire
- **Réponse** : { encryptionReady: boolean, configuredProviders: string[] }

### `PUT /api/v1/techniques/admin/integrations/{fournisseur}`

- **Domaine** : Contenu du site & médias → `content-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `techniques.integrations` : modifier
- **Requête** : { configuration: object } — valeurs validées côté serveur et chiffrées en base
- **Réponse** : { fournisseur: string, configured: boolean } — aucune clé renvoyée
- **Erreurs** : 400 Fournisseur ou configuration invalide ; 503 INTEGRATIONS_MASTER_KEY absente

### `DELETE /api/v1/techniques/admin/integrations/{fournisseur}`

- **Domaine** : Contenu du site & médias → `content-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `techniques.integrations` : modifier
- **Réponse** : { fournisseur: string, deleted: boolean }

### `POST /api/v1/techniques/medias/signatures`

- **Domaine** : Contenu du site & médias → `content-service`
- **Accès** : connecté
- **Requête** : MediaSignatureInput { folder (liste MEDIA_FOLDERS), resourceType?: image|video|auto, filename? ≤ 255, size (octets, entier ≥ 1), mimeType }
- **Réponse** : MediaSignatureDTO { cloudName, apiKey, timestamp, signature, folder, publicId, resourceType: image|video|raw, uploadUrl, maxBytes }
- **Erreurs** : 400 Dossier non autorisé ou taille invalide ; 401 Pas de session valide ; 403 Jeton « Voir comme » (écriture) ; 413 Image > 10 Mo, vidéo > 50 Mo, PDF > 20 Mo ; 415 Type non accepté (jpeg/png/webp/gif, mp4/webm/quicktime, pdf) ; 503 Clés Cloudinary absentes de la configuration du serveur
- **Notes** : signature = SHA-1 hexadécimal de « folder=<folder>&public_id=<publicId>&timestamp=<timestamp> » + secret du compte du dossier (principal, academy ou commerce). Le navigateur envoie ensuite à uploadUrl, en multipart/form-data : file, api_key, timestamp, signature, folder, public_id (XMLHttpRequest, progression réelle) et garde secure_url, public_id, format, bytes, original_filename, resource_type. Clés serveur : CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET (api/.env.example).

### `PATCH /api/v1/identite/comptes/moi`

- **Domaine** : Identité & accès → `identity-service`
- **Accès** : connecté
- **Requête** : AccountUpdateInput { fullName? (lettres, 2–80), email? (valide, ≤ 160, minuscules ; vide = inchangé), region? (2–60, sans HTML ni SQL) } — au moins un champ (accountUpdateSchema)
- **Réponse** : { user: AccountDTO }
- **Erreurs** : 400 Aucun champ (« Aucune modification demandée. ») ou champ invalide : `{ error, fieldErrors }` ; 401 Pas de session valide ; 403 Jeton « Voir comme » (écriture) ; 409 E-mail déjà enregistré sur un autre compte
- **Notes** : Le compte modifié est TOUJOURS celui de la session (aucun identifiant envoyé). Écran « Mon compte » de chaque espace (même écran pour tous les rôles) ; la session affichée reprend le compte renvoyé. Action journalisée USER_UPDATED (champs modifiés).

### `POST /api/v1/devis/admin/devis/:id/etude`

- **Domaine** : Devis & projets → `quotes-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `devis.devis` : modifier
- **Requête** : Aucun corps (numéro du devis DEV-AAAA-NNNN dans le chemin)
- **Réponse** : { quote: QuoteDTO } (status EN_ETUDE)
- **Erreurs** : 401 Pas de session valide ; 403 Rôle autre qu'ADMIN ou jeton « Voir comme » (écriture) ; 404 Devis introuvable ; 409 Devis pas EN_ATTENTE (« Seule une demande en attente peut être mise à l'étude. »)
- **Notes** : Admin → Devis & projets : action « Mettre en étude » (devis EN_ATTENTE seulement). Le client ne peut plus annuler sa demande (DELETE /api/quotes/:id → 409). Action journalisée QUOTE_IN_REVIEW.

### `POST /api/v1/devis/admin/devis/:id/annulation`

- **Domaine** : Devis & projets → `quotes-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `devis.devis` : supprimer
- **Requête** : cancelReasonSchema { reason: texte 5–1000 (HTML refusé) } ; Idempotency-Key facultatif
- **Réponse** : { quote: QuoteDTO } (status ANNULE, cancelledAt, cancelReason ; paymentStatus inchangé)
- **Erreurs** : 400 Indiquez le motif de l'annulation (5 caractères minimum). ; 401 Pas de session valide ; 403 Rôle autre qu'ADMIN ou jeton « Voir comme » (écriture) ; 404 Devis introuvable ; 409 Devis pas VALIDE (« Seul un devis accepté peut être annulé de cette façon. »)
- **Notes** : Arrête un devis accepté sans rien effacer. Paiement attendu annulé (déjà payé : « remboursement requis » côté Paiements) ; missions non commencées annulées ; projet partenaire EN_COURS annulé. Déjà ANNULE → même réponse. Admin → Devis & projets : action « Annuler ce devis accepté » (motif obligatoire). Audit QUOTE_CANCELLED.

### `GET /api/v1/paiements/moyens`

- **Domaine** : Paiements (Wave, Orange Money, reversements) → `payments-service`
- **Accès** : public
- **Réponse** : { methods: PaymentMethodPublicDTO[] } — moyens activés (operator, label, mode, merchantNumber? en MANUEL)

### `GET /api/v1/paiements/admin/moyens`

- **Domaine** : Paiements (Wave, Orange Money, reversements) → `payments-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `paiements.moyens` : lire
- **Réponse** : { methods: PaymentMethodAdminDTO[] } — + enabled, keysConfigured (booléen, jamais la clé)
- **Erreurs** : 401 Pas de session valide ; 403 Rôle insuffisant ou jeton « Voir comme » (écriture)

### `PUT /api/v1/paiements/admin/moyens/:operateur`

- **Domaine** : Paiements (Wave, Orange Money, reversements) → `payments-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `paiements.moyens` : modifier
- **Requête** : paymentMethodUpdateSchema { enabled, mode: MANUEL | AUTOMATIQUE, merchantNumber? (obligatoire en MANUEL activé) }
- **Réponse** : { method: PaymentMethodAdminDTO }
- **Erreurs** : 400 Requête invalide : `{ error, fieldErrors }` (un message par champ) ; 401 Pas de session valide ; 403 Rôle insuffisant ou jeton « Voir comme » (écriture) ; 404 Moyen de paiement inconnu. ; 422 AUTOMATIQUE sans clés configurées (fieldErrors.mode)

### `POST /api/v1/paiements/paiements`

- **Domaine** : Paiements (Wave, Orange Money, reversements) → `payments-service`
- **Accès** : public
- **Requête** : paymentInitiateSchema { purpose, reference (id de l'objet), method: wave | orange_money, phone? (invité) } + Idempotency-Key
- **Réponse** : 201 { payment: PaymentDTO, next: PaymentStartDTO { mode: redirect | manual, url, instructions?, merchantNumber? } }
- **Erreurs** : 400 Requête invalide : `{ error, fieldErrors }` (un message par champ) ; 400 En-tête Idempotency-Key absent ou mal formé (8 à 128 caractères) ; 403 Paiement d'un autre compte, ou téléphone différent (invité), ou lecture seule ; 404 Aucun paiement en attente pour cette référence. ; 409 Paiement déjà confirmé, remboursé ou annulé ; 422 Moyen de paiement désactivé
- **Notes** : Depuis ECHOUE : le paiement repasse EN_ATTENTE (nouvel essai).

### `GET /api/v1/paiements/paiements`

- **Domaine** : Paiements (Wave, Orange Money, reversements) → `payments-service`
- **Accès** : connecté
- **Réponse** : { count, payments: PaymentDTO[] } — paiements du compte connecté, plus récents d'abord
- **Erreurs** : 401 Pas de session valide

### `GET /api/v1/paiements/paiements/:id`

- **Domaine** : Paiements (Wave, Orange Money, reversements) → `payments-service`
- **Accès** : public
- **Requête** : ?phone= (obligatoire sans session : téléphone enregistré du paiement invité)
- **Réponse** : { payment: PaymentDTO } — statut à jour (page /paiement/retour)
- **Erreurs** : 401 Ni session ni téléphone ; 404 Paiement introuvable

### `GET /api/v1/paiements/admin/paiements`

- **Domaine** : Paiements (Wave, Orange Money, reversements) → `payments-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `paiements.paiements` : lire
- **Requête** : ?status= (défaut EN_ATTENTE, ALL) &purpose= &method= &refundRequired=
- **Réponse** : { count, payments: PaymentDTO[] }
- **Erreurs** : 400 Requête invalide : `{ error, fieldErrors }` (un message par champ) ; 401 Pas de session valide ; 403 Rôle insuffisant ou jeton « Voir comme » (écriture)

### `POST /api/v1/paiements/paiements/:id/confirmation`

- **Domaine** : Paiements (Wave, Orange Money, reversements) → `payments-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `paiements.paiements` : valider
- **Requête** : paymentConfirmSchema { operatorReference?, note? } + Idempotency-Key
- **Réponse** : { payment: PaymentDTO }
- **Erreurs** : 400 Requête invalide : `{ error, fieldErrors }` (un message par champ) ; 400 En-tête Idempotency-Key absent ou mal formé (8 à 128 caractères) ; 401 Pas de session valide ; 403 Rôle insuffisant ou jeton « Voir comme » (écriture) ; 404 Paiement introuvable ; 409 Paiement annulé, ou référence opérateur déjà utilisée
- **Notes** : L'objet est servi : commande → paiement SUCCES, inscription → PAYE.

### `POST /api/v1/paiements/paiements/:id/echec`

- **Domaine** : Paiements (Wave, Orange Money, reversements) → `payments-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `paiements.paiements` : modifier
- **Requête** : paymentFailSchema { reason? }
- **Réponse** : { payment: PaymentDTO }
- **Erreurs** : 400 Requête invalide : `{ error, fieldErrors }` (un message par champ) ; 401 Pas de session valide ; 403 Rôle insuffisant ou jeton « Voir comme » (écriture) ; 404 Paiement introuvable ; 409 Déjà confirmé, annulé ou déjà en échec

### `POST /api/v1/paiements/paiements/:id/annulation`

- **Domaine** : Paiements (Wave, Orange Money, reversements) → `payments-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `paiements.paiements` : supprimer
- **Requête** : cancelReasonSchema { reason 5–1000 } + Idempotency-Key
- **Réponse** : { payment: PaymentDTO } — EN_ATTENTE / ECHOUE → ANNULE ; déjà ANNULE : même réponse
- **Erreurs** : 400 Requête invalide : `{ error, fieldErrors }` (un message par champ) ; 400 En-tête Idempotency-Key absent ou mal formé (8 à 128 caractères) ; 401 Pas de session valide ; 403 Rôle insuffisant ou jeton « Voir comme » (écriture) ; 404 Paiement introuvable ; 409 Paiement confirmé ou remboursé
- **Notes** : Paiement resté sans suite ; l'objet d'origine n'est pas modifié. Journalisé PAYMENT_CANCELLED.

### `POST /api/v1/paiements/paiements/:id/remboursements`

- **Domaine** : Paiements (Wave, Orange Money, reversements) → `payments-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `paiements.paiements` : valider
- **Requête** : paymentRefundSchema { amountFCFA ≥ 1, reason 5–1000, operatorReference (unique) } + Idempotency-Key
- **Réponse** : 201 { payment: PaymentDTO, refund: RefundDTO }
- **Erreurs** : 400 Requête invalide : `{ error, fieldErrors }` (un message par champ) ; 400 En-tête Idempotency-Key absent ou mal formé (8 à 128 caractères) ; 401 Pas de session valide ; 403 Rôle insuffisant ou jeton « Voir comme » (écriture) ; 404 Paiement introuvable ; 409 Paiement non confirmé, ou référence déjà utilisée ; 422 Montant supérieur au reste remboursable

### `POST /api/v1/paiements/rappels/:operateur`

- **Domaine** : Paiements (Wave, Orange Money, reversements) → `payments-service`
- **Accès** : public
- **Requête** : Corps brut de l'opérateur + en-tête de signature
- **Réponse** : { received: true }
- **Erreurs** : 401 Signature absente ou invalide ; 404 Opérateur inconnu

### `GET /api/v1/paiements/admin/reversements`

- **Domaine** : Paiements (Wave, Orange Money, reversements) → `payments-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `paiements.reversements` : lire
- **Requête** : ?status= (défaut EN_ATTENTE, ALL) &origin= ACADEMY | PRESTATIONS | AMBASSADEURS | PARTENAIRES
- **Réponse** : { count, payouts: PayoutDTO[] }
- **Erreurs** : 400 Requête invalide : `{ error, fieldErrors }` (un message par champ) ; 401 Pas de session valide ; 403 Rôle insuffisant ou jeton « Voir comme » (écriture)

### `POST /api/v1/paiements/admin/reversements/:id/decision`

- **Domaine** : Paiements (Wave, Orange Money, reversements) → `payments-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `paiements.reversements` : valider
- **Requête** : payoutDecisionSchema { decision: PAYE | REJETE, transactionRef (si PAYE, unique), notes (si REJETE, ≥ 5) } + Idempotency-Key
- **Réponse** : { payout: PayoutDTO, message }
- **Erreurs** : 400 Requête invalide : `{ error, fieldErrors }` (un message par champ) ; 400 En-tête Idempotency-Key absent ou mal formé (8 à 128 caractères) ; 401 Pas de session valide ; 403 Rôle insuffisant ou jeton « Voir comme » (écriture) ; 404 Demande de retrait introuvable. ; 409 Déjà traitée, ou référence déjà utilisée

### `GET /api/v1/documents/documents`

- **Domaine** : Support, notifications & documents → `support-service`
- **Accès** : connecté
- **Permission d'équipe** : `documents.factures` : lire
- **Requête** : ?type= certificate | invoice | quote (facultatif)
- **Réponse** : { count, documents: MyDocumentDTO[] } — factures émises, PDF archivés, certificats ; plus récents d'abord ; ADMIN : tous
- **Erreurs** : 400 Type inconnu : `{ error, fieldErrors }` ; 401 Pas de session valide
- **Notes** : Chaque facture porte `sourceId` (objet facturé : numéro de commande CMD-… ou référence libre) : « Mes commandes » y retrouve la facture officielle d'une commande. Une commande n'a de facture qu'une fois payée (CommandePayee). Écart signalé : `sourceId` n'est pas encore dans le DocumentDto du contrat v1.

### `GET /api/v1/documents/factures/:numero`

- **Domaine** : Support, notifications & documents → `support-service`
- **Accès** : connecté
- **Permission d'équipe** : `documents.factures` : lire
- **Réponse** : { invoice: InvoiceDocumentDTO } — reprise de la facture enregistrée, sans la régénérer
- **Erreurs** : 401 Pas de session valide ; 404 Facture introuvable (ou d'un autre compte : pas de distinction)
- **Notes** : Propriétaire de la facture ou ADMIN.

### `POST /api/v1/documents/factures/:numero/annulation`

- **Domaine** : Support, notifications & documents → `support-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `documents.factures` : supprimer
- **Requête** : invoiceCancelSchema { reason 5–500 }
- **Réponse** : { invoice: InvoiceDocumentDTO } — EN_ATTENTE → ANNULEE ; déjà ANNULEE : même réponse
- **Erreurs** : 400 Motif absent ou trop court → { error, fieldErrors: { reason } } ; 401 Pas de session valide ; 403 Rôle autre qu'ADMIN ou jeton « Voir comme » ; 404 Facture introuvable ; 409 Cette facture est payée : elle ne s'annule que par un remboursement intégral.
- **Notes** : Facture libre jamais payée (émise par erreur) : numéro conservé, rien n'est effacé ; le paiement attendu FACTURE est annulé (FactureAnnulee) ; la vérification publique la montre « annulée » (valid = false). Journalisé INVOICE_CANCELLED.

### `GET /api/v1/documents/factures/:numero/verification`

- **Domaine** : Support, notifications & documents → `support-service`
- **Accès** : public
- **Réponse** : { verification: InvoiceVerificationDTO } — numéro, date, montant, statut, vendeur, client abrégé (ni téléphone, ni e-mail, ni adresse)
- **Erreurs** : 404 Numéro inconnu ou mal formé ; 429 Trop de vérifications depuis la même adresse
- **Notes** : Cible du lien imprimé sur la facture : /factures/<numéro>/verification.

### `POST /api/v1/prestations/admin/missions`

- **Domaine** : Prestations (pros, missions, réservations) → `services-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `prestations.missions` : creer
- **Requête** : missionPublishSchema { devisId?, category, title 2–150, description 10–3000, clientId?, clientName, clientPhone, region 2–60, address 5–200, rewardFCFA 0–100 000 000, clientPriceFCFA? 0–100 000 000 (forcé à 0 avec devisId), scheduledDate (aujourd'hui ou plus tard), proId? }
- **Réponse** : 201 { mission: MissionDTO } — statut DISPONIBLE (ouverte, ou directe si proId)
- **Erreurs** : 400 Champ invalide : `{ error, fieldErrors }` (un message par champ) ; 401 Pas de session valide ; 403 Rôle autre qu'ADMIN, ou jeton « Voir comme » ; 404 Devis introuvable (devisId inconnu ou non accepté) / Ce professionnel est introuvable. ; 409 Ce devis a été annulé : aucune mission ne peut plus en être publiée. ; 422 Mission hors de la spécialité de ce prestataire.
- **Notes** : Avec devisId, les champs absents sont repris du devis accepté. Mission directe : visible du seul prestataire destinataire ; ouverte : de tous les prestataires de la spécialité. Audit ADMIN_MISSION_PUBLISHED.

### `POST /api/v1/prestations/admin/missions/:id/annulation`

- **Domaine** : Prestations (pros, missions, réservations) → `services-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `prestations.missions` : supprimer
- **Requête** : cancelReasonSchema { reason: texte 5–1000 (HTML refusé) } ; Idempotency-Key facultatif
- **Réponse** : { mission: MissionDTO } — statut ANNULEE, cancelledAt, cancelReason
- **Erreurs** : 400 Indiquez le motif de l'annulation (5 caractères minimum). ; 401 Pas de session valide ; 403 Rôle autre qu'ADMIN, ou jeton « Voir comme » ; 404 Mission introuvable. ; 409 Mission en route, sur site, en travaux ou terminée : « Cette mission a déjà commencé ou est close : elle ne peut plus être annulée. »
- **Notes** : Seulement DISPONIBLE ou ACCEPTEE ; rien n'est crédité au prestataire. Déjà ANNULEE → même réponse. Admin → Missions → « Missions des prestataires » : action « Annuler la mission ». Audit ADMIN_MISSION_CANCELLED.

### `POST /api/v1/prestations/admin/missions/:id/interruption`

- **Domaine** : Prestations (pros, missions, réservations) → `services-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `prestations.missions` : modifier
- **Requête** : cancelReasonSchema { reason: texte 5–1000 (HTML refusé) } ; Idempotency-Key facultatif
- **Réponse** : { mission: MissionDTO } — statut ANNULEE, interrupted vrai, cancelledAt, cancelReason
- **Erreurs** : 400 Indiquez le motif de l'annulation (5 caractères minimum). ; 401 Pas de session valide ; 403 Rôle autre qu'ADMIN, ou jeton « Voir comme » ; 404 Mission introuvable. ; 409 Mission DISPONIBLE, ACCEPTEE ou TERMINEE : « Seule une mission en route, sur site ou en travaux peut être interrompue (…) »
- **Notes** : Mission déjà partie qui ne sera pas terminée : rien n'est crédité au prestataire ni encaissé. Déjà ANNULEE → même réponse. Admin → Missions → « Missions des prestataires » : action « Interrompre la mission ». Audit ADMIN_MISSION_INTERRUPTED.

### `POST /api/v1/prestations/reservations/:id/rattachement`

- **Domaine** : Prestations (pros, missions, réservations) → `services-service`
- **Accès** : connecté
- **Requête** : { token } — claimToken rendu par POST /api/marketplace/book sans session
- **Réponse** : { booking: MarketplaceBookingDTO } — la réservation invitée passe dans l'espace du client
- **Erreurs** : 400 Jeton absent : « Le jeton de la réservation est obligatoire. » ; 401 Pas de session valide ; 403 Jeton « Voir comme », ou le prestataire réservé lui-même ; 404 Inconnue, déjà rattachée à un autre compte, jeton faux ou 24 h passées : « Réservation introuvable. »
- **Notes** : Une seule fois, sous 24 h ; déjà rattachée à ce compte → 200 sans changement. Audit BOOKING_CLAIMED.

### `POST /api/v1/prestations/client/reservations/:id/annulation`

- **Domaine** : Prestations (pros, missions, réservations) → `services-service`
- **Accès** : connecté
- **Requête** : bookingCancelSchema { reason?: texte ≤ 500 (HTML refusé) } ; Idempotency-Key facultatif
- **Réponse** : { booking: MarketplaceBookingDTO } — statut ANNULEE, cancelledBy CLIENT, canCancel false
- **Erreurs** : 400 Le motif : 500 caractères maximum. ; 401 Pas de session valide ; 403 Jeton « Voir comme » ; 404 Réservation inconnue ou d'un autre client : « Réservation introuvable. » ; 409 Réservation EN_COURS, TERMINEE ou déjà ANNULEE : « Cette réservation a déjà démarré ou est close : elle ne peut plus être annulée. Contactez le prestataire ou SEN AURA TECH. »
- **Notes** : Seulement la réservation du client connecté, EN_ATTENTE ou CONFIRMEE (GET /api/client/bookings renvoie canCancel). Client → Techniciens réservés : bouton « Annuler ma réservation ». Audit BOOKING_CANCELLED_BY_CLIENT.

### `POST /api/v1/partenaires/admin/projets`

- **Domaine** : Partenaires → `partners-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `partenaires.projets` : creer
- **Requête** : partnerProjectCreateSchema { partnerId, title 2–120, clientName 2–120, amountFCFA 1–5 000 000 000, commissionFCFA? ≤ amountFCFA (absent = barème partenaire) }
- **Réponse** : 201 { project: PartnerProjectDTO } — statut EN_COURS, référence PPRJ-AAAA-NNNN
- **Erreurs** : 400 Champ invalide : `{ error, fieldErrors }` (un message par champ) ; 401 Pas de session valide ; 403 Rôle autre qu'ADMIN, ou jeton « Voir comme » ; 404 Fiche partenaire introuvable. ; 409 Ce partenaire n'est pas validé : impossible de lui rattacher un projet.
- **Notes** : Journalisé (PARTNER_PROJECT_CREATED). Barème : 10 % < 100 000, 12 % < 500 000, 15 % < 1 000 000, 20 % à partir de 1 000 000 (arrondi inférieur).

### `PUT /api/v1/partenaires/admin/projets/:id/statut`

- **Domaine** : Partenaires → `partners-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `partenaires.projets` : modifier
- **Requête** : partnerProjectStatusSchema { status: LIVRE | PAYE | ANNULE }
- **Réponse** : { project: PartnerProjectDTO }
- **Erreurs** : 400 Le statut n'est pas valide. ; 401 Pas de session valide ; 403 Rôle autre qu'ADMIN, ou jeton « Voir comme » ; 404 Projet introuvable. ; 409 Ce changement de statut n'est pas permis pour ce projet. (EN_COURS → LIVRE → PAYE ; EN_COURS → ANNULE)
- **Notes** : PAYE rend la commission acquise (solde disponible du partenaire) ; ANNULE abandonne la commission prévisionnelle. Projets d'origine devis : créés à l'acceptation du devis (code partenaire retenu), annulés avec le devis. Journalisé (PARTNER_PROJECT_STATUS).

### `GET /api/v1/abonnements/formules`

- **Domaine** : Abonnements des profils pro → `subscriptions-service`
- **Accès** : public
- **Requête** : ?profileType= VENDEUR | PROFESSIONAL | FORMATEUR | AMBASSADOR (absent = toutes)
- **Réponse** : { plans: SubscriptionPlanDTO[] } — catalogue hors formules techniques, source unique des prix
- **Erreurs** : 400 Type de profil invalide.

### `GET /api/v1/abonnements/abonnements`

- **Domaine** : Abonnements des profils pro → `subscriptions-service`
- **Accès** : connecté
- **Réponse** : { subscriptions: SubscriptionRowDTO[] } — abonnements de tous les profils du compte (avec profile_type), du plus récent au plus ancien
- **Erreurs** : 401 Pas de session valide
- **Notes** : Un abonnement ACTIVE dont l'échéance est passée (ou TRIAL dont l'essai est fini) est renvoyé EXPIRED.

### `POST /api/v1/abonnements/abonnements/:id/renouvellement`

- **Domaine** : Abonnements des profils pro → `subscriptions-service`
- **Accès** : connecté
- **Requête** : subscriptionRenewSchema { planId? (même type de profil), billingCycle? MONTHLY | YEARLY, paymentMethod? } + en-tête Idempotency-Key
- **Réponse** : 201 { subscription: SubscriptionRowDTO } — PENDING_PAYMENT, prix du catalogue
- **Erreurs** : 400 Formule d'abonnement invalide. / En-tête Idempotency-Key absent ; 401 Pas de session valide ; 403 Jeton « Voir comme » (écriture) ; 404 Abonnement introuvable. (inconnu ou d'un autre compte) ; 409 Une demande d'abonnement est déjà en attente de paiement pour ce profil. ; 422 Profil suspendu ou en attente de validation
- **Notes** : Le paiement de l'abonnement est demandé à part (contexte paiements, objet SUBSCRIPTION).

### `GET /api/v1/paiements/admin/baremes-reversement`

- **Domaine** : Paiements (Wave, Orange Money, reversements) → `payments-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `paiements.baremes` : lire
- **Requête** : ?origin= ACADEMY | PRESTATIONS | AMBASSADEURS | PARTENAIRES (absent = toutes)
- **Réponse** : { baremes: BaremeReversementDTO[] } — versions en vigueur, futures et passées, plus récentes d'abord
- **Erreurs** : 401 Pas de session valide ; 403 Rôle autre qu'ADMIN, ou jeton « Voir comme » : Accès réservé à ce type de compte.

### `POST /api/v1/paiements/admin/baremes-reversement`

- **Domaine** : Paiements (Wave, Orange Money, reversements) → `payments-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `paiements.baremes` : creer
- **Requête** : baremeReversementSchema { origin, minimumFCFA ≥ 1, maximumFCFA ≥ minimum, singlePending? (faux par défaut), validFrom? }
- **Réponse** : 201 { bareme: BaremeReversementDTO }
- **Erreurs** : 400 Barème invalide : le minimum doit être ≥ 1 et le maximum ≥ au minimum. (+ fieldErrors) ; 401 Pas de session valide ; 403 Rôle autre qu'ADMIN, ou jeton « Voir comme » : Accès réservé à ce type de compte. ; 409 Le barème a été modifié entre-temps. Rechargez la page. ; 422 validFrom dans le passé : Un barème ne peut pas prendre effet dans le passé.
- **Notes** : Ajout seul : la version précédente est fermée (validTo = validFrom de la nouvelle) ; jamais rétroactif (validFrom absent = maintenant) ; une version qui commence avant la dernière publiée est refusée (409). Les éléments déjà créés gardent la valeur figée de leur version.

### `GET /api/v1/academy/admin/baremes-academy`

- **Domaine** : Academy (formations, formateurs, certificats) → `academy-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `academy.baremes` : lire
- **Réponse** : { baremes: BaremeAcademyDTO[] } — versions en vigueur, futures et passées, plus récentes d'abord
- **Erreurs** : 401 Pas de session valide ; 403 Rôle autre qu'ADMIN, ou jeton « Voir comme » : Accès réservé à ce type de compte.

### `POST /api/v1/academy/admin/baremes-academy`

- **Domaine** : Academy (formations, formateurs, certificats) → `academy-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `academy.baremes` : creer
- **Requête** : baremeAcademySchema { trainerPercent 0–100 (part formateur des inscriptions payées), validFrom? }
- **Réponse** : 201 { bareme: BaremeAcademyDTO }
- **Erreurs** : 400 Données invalides. (+ fieldErrors) ; 401 Pas de session valide ; 403 Rôle autre qu'ADMIN, ou jeton « Voir comme » : Accès réservé à ce type de compte. ; 409 Le barème a été modifié entre-temps. Rechargez la page. ; 422 validFrom dans le passé : Un barème ne peut pas prendre effet dans le passé.
- **Notes** : Ajout seul : la version précédente est fermée (validTo = validFrom de la nouvelle) ; jamais rétroactif (validFrom absent = maintenant) ; une version qui commence avant la dernière publiée est refusée (409). Les éléments déjà créés gardent la valeur figée de leur version.

### `GET /api/v1/ambassadeurs/admin/baremes-commission`

- **Domaine** : Programme ambassadeurs → `ambassadors-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `ambassadeurs.baremes` : lire
- **Réponse** : { baremes: BaremeCommissionDTO[] } — versions en vigueur, futures et passées, plus récentes d'abord
- **Erreurs** : 401 Pas de session valide ; 403 Rôle autre qu'ADMIN, ou jeton « Voir comme » : Accès réservé à ce type de compte.

### `POST /api/v1/ambassadeurs/admin/baremes-commission`

- **Domaine** : Programme ambassadeurs → `ambassadors-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `ambassadeurs.baremes` : creer
- **Requête** : baremeCommissionSchema { tiers: 1–10 × { minFCFA, ratePercent 1–100 } (premier seuil 0, seuils croissants), defaultAmbassadorRate 1–100, validFrom? }
- **Réponse** : 201 { bareme: BaremeCommissionDTO }
- **Erreurs** : 400 Données invalides. (+ fieldErrors) ; 401 Pas de session valide ; 403 Rôle autre qu'ADMIN, ou jeton « Voir comme » : Accès réservé à ce type de compte. ; 409 Le barème a été modifié entre-temps. Rechargez la page. ; 422 validFrom dans le passé : Un barème ne peut pas prendre effet dans le passé.
- **Notes** : Ajout seul : la version précédente est fermée (validTo = validFrom de la nouvelle) ; jamais rétroactif (validFrom absent = maintenant) ; une version qui commence avant la dernière publiée est refusée (409). Les éléments déjà créés gardent la valeur figée de leur version.

### `GET /api/v1/partenaires/admin/baremes-partenaire`

- **Domaine** : Partenaires → `partners-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `partenaires.baremes` : lire
- **Réponse** : { baremes: BaremePartenaireDTO[] } — versions en vigueur, futures et passées, plus récentes d'abord
- **Erreurs** : 401 Pas de session valide ; 403 Rôle autre qu'ADMIN, ou jeton « Voir comme » : Accès réservé à ce type de compte.

### `POST /api/v1/partenaires/admin/baremes-partenaire`

- **Domaine** : Partenaires → `partners-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `partenaires.baremes` : creer
- **Requête** : baremePartenaireSchema { tiers: 1–10 × { minFCFA, ratePercent 1–100 } (premier seuil 0), validFrom? }
- **Réponse** : 201 { bareme: BaremePartenaireDTO }
- **Erreurs** : 400 Données invalides. (+ fieldErrors) ; 401 Pas de session valide ; 403 Rôle autre qu'ADMIN, ou jeton « Voir comme » : Accès réservé à ce type de compte. ; 409 Le barème a été modifié entre-temps. Rechargez la page. ; 422 validFrom dans le passé : Un barème ne peut pas prendre effet dans le passé.
- **Notes** : Ajout seul : la version précédente est fermée (validTo = validFrom de la nouvelle) ; jamais rétroactif (validFrom absent = maintenant) ; une version qui commence avant la dernière publiée est refusée (409). Les éléments déjà créés gardent la valeur figée de leur version.

### `GET /api/v1/documents/admin/baremes-fiscaux`

- **Domaine** : Support, notifications & documents → `support-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `documents.baremes` : lire
- **Réponse** : { baremes: BaremeFiscalDTO[] } — versions en vigueur, futures et passées, plus récentes d'abord
- **Erreurs** : 401 Pas de session valide ; 403 Rôle autre qu'ADMIN, ou jeton « Voir comme » : Accès réservé à ce type de compte.

### `POST /api/v1/documents/admin/baremes-fiscaux`

- **Domaine** : Support, notifications & documents → `support-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `documents.baremes` : creer
- **Requête** : baremeFiscalSchema { validFrom (obligatoire), vatRate 0–100, eurRateFCFA > 0, usdRateFCFA > 0 (6 décimales au plus) }
- **Réponse** : 201 { bareme: BaremeFiscalDTO }
- **Erreurs** : 400 Barème invalide : TVA entre 0 et 100 %, taux de change positifs. (+ fieldErrors) ; 401 Pas de session valide ; 403 Rôle autre qu'ADMIN, ou jeton « Voir comme » : Accès réservé à ce type de compte. ; 409 Le barème a changé entre-temps. Rechargez puis réessayez. ; 422 validFrom dans le passé : Un barème ne peut pas s'appliquer à une date passée.
- **Notes** : Ajout seul : la version précédente est fermée (validTo = validFrom de la nouvelle) ; jamais rétroactif (validFrom absent = maintenant) ; une version qui commence avant la dernière publiée est refusée (409). Les éléments déjà créés gardent la valeur figée de leur version.

### `GET /api/v1/abonnements/admin/tarifs-formules`

- **Domaine** : Abonnements des profils pro → `subscriptions-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `abonnements.tarifs` : lire
- **Requête** : ?planId= (absent = toutes les formules)
- **Réponse** : { tariffs: TarifFormuleDTO[] } — versions en vigueur, futures et passées, plus récentes d'abord
- **Erreurs** : 401 Pas de session valide ; 403 Rôle autre qu'ADMIN, ou jeton « Voir comme » : Accès réservé à ce type de compte.

### `POST /api/v1/abonnements/admin/tarifs-formules`

- **Domaine** : Abonnements des profils pro → `subscriptions-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `abonnements.tarifs` : creer
- **Requête** : tarifFormuleSchema { planId (formule du catalogue), priceMonthlyFCFA ≥ 0, priceYearlyFCFA ≥ 0, trialDays 0–365, validFrom? }
- **Réponse** : 201 { tariff: TarifFormuleDTO }
- **Erreurs** : 400 Tarif invalide : prix entiers en FCFA ≥ 0 et jours d'essai entre 0 et 365. (+ fieldErrors) ; 401 Pas de session valide ; 403 Rôle autre qu'ADMIN, ou jeton « Voir comme » : Accès réservé à ce type de compte. ; 404 Formule introuvable. ; 409 Le tarif a été modifié entre-temps. Rechargez puis réessayez. ; 422 validFrom dans le passé : Un nouveau tarif ne peut pas commencer dans le passé.
- **Notes** : Ajout seul : la version précédente est fermée (validTo = validFrom de la nouvelle) ; jamais rétroactif (validFrom absent = maintenant) ; une version qui commence avant la dernière publiée est refusée (409). Les éléments déjà créés gardent la valeur figée de leur version.

### `GET /api/v1/identite/admin/equipe/permissions`

- **Domaine** : Identité & accès → `identity-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `identite.equipe` : lire
- **Réponse** : { actions: TeamAction[] (6), resources: TeamResourceDTO[] } — par module puis libellé, réservées comprises
- **Erreurs** : 401 Pas de session valide ; 403 Pas ADMIN (membre d'équipe compris) : Accès réservé aux administrateurs.

### `GET /api/v1/identite/admin/equipe/roles`

- **Domaine** : Identité & accès → `identity-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `identite.equipe` : lire
- **Requête** : ?includeArchived=true pour voir aussi les rôles ARCHIVE
- **Réponse** : { roles: TeamRoleDTO[] } — modèles d'abord, puis par nom
- **Erreurs** : 401 Pas de session valide ; 403 Pas ADMIN (membre d'équipe compris) : Accès réservé aux administrateurs.

### `POST /api/v1/identite/admin/equipe/roles`

- **Domaine** : Identité & accès → `identity-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `identite.equipe` : creer
- **Requête** : TeamRoleInput { name (2–60), description? (≤ 300), permissions: TeamPermissionDTO[], copyOf? }
- **Réponse** : 201 { role: TeamRoleDTO } — « lire » ajouté d'office, doublons fusionnés
- **Erreurs** : 400 Corps invalide : Vérifiez les informations du rôle. (+ fieldErrors) ; 400 Aucune permission : Cochez au moins une permission. ; 400 Ressource ou action inconnue : « Permission inconnue : {ressource} : {action}. » ; 400 Ressource réservée : « Cette permission est réservée au super-administrateur : {ressource}. » ; 401 Pas de session valide ; 403 Pas ADMIN (membre d'équipe compris) : Accès réservé aux administrateurs. ; 409 Un rôle porte déjà ce nom.
- **Notes** : Journalisé TEAM_ROLE_CREATED (copie de… si copyOf).

### `PUT /api/v1/identite/admin/equipe/roles/:roleId`

- **Domaine** : Identité & accès → `identity-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `identite.equipe` : modifier
- **Requête** : TeamRoleInput (liste complète des permissions, qui remplace l'ancienne)
- **Réponse** : { role: TeamRoleDTO, affectedMembers: number } — droits des titulaires changés immédiatement
- **Erreurs** : 400 Corps invalide : Vérifiez les informations du rôle. (+ fieldErrors) ; 400 Aucune permission : Cochez au moins une permission. ; 400 Ressource ou action inconnue : « Permission inconnue : {ressource} : {action}. » ; 400 Ressource réservée : « Cette permission est réservée au super-administrateur : {ressource}. » ; 401 Pas de session valide ; 403 Pas ADMIN (membre d'équipe compris) : Accès réservé aux administrateurs. ; 404 Rôle introuvable. ; 409 Rôle modèle : Un rôle modèle ne se modifie pas : faites-en une copie. ; 409 Rôle archivé : Ce rôle a été archivé. ; 409 Un rôle porte déjà ce nom.
- **Notes** : Journalisé TEAM_ROLE_UPDATED (avant → après).

### `POST /api/v1/identite/admin/equipe/roles/:roleId/archivage`

- **Domaine** : Identité & accès → `identity-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `identite.equipe` : supprimer
- **Réponse** : { role: TeamRoleDTO }
- **Erreurs** : 401 Pas de session valide ; 403 Pas ADMIN (membre d'équipe compris) : Accès réservé aux administrateurs. ; 404 Rôle introuvable. ; 409 Rôle modèle : Un rôle modèle ne se modifie pas : faites-en une copie. ; 409 Déjà archivé : Ce rôle a été archivé. ; 409 Encore attribué : « Ce rôle est encore attribué à {nombre} personne(s) : retirez d'abord ces délégations. »
- **Notes** : Journalisé TEAM_ROLE_ARCHIVED.

### `GET /api/v1/identite/admin/equipe/membres`

- **Domaine** : Identité & accès → `identity-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `identite.equipe` : lire
- **Requête** : ?includeEnded=true pour voir aussi les délégations RETIREE et EXPIREE
- **Réponse** : { members: TeamMemberDTO[] } — par nom ; comptes avec une délégation (ouverte, sauf includeEnded)
- **Erreurs** : 401 Pas de session valide ; 403 Pas ADMIN (membre d'équipe compris) : Accès réservé aux administrateurs.
- **Notes** : Lecture = expiration : une délégation ouverte dont la date de fin est passée est rendue EXPIREE.

### `POST /api/v1/identite/admin/equipe/delegations`

- **Domaine** : Identité & accès → `identity-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `identite.equipe` : creer
- **Requête** : DelegationGrantInput { userId, roleId, scope? ({ type: ALL } par défaut), startsAt?, endsAt? }
- **Réponse** : 201 { delegation: DelegationDTO }
- **Erreurs** : 400 Corps invalide : Vérifiez les informations de la délégation. (+ fieldErrors) ; 400 Dates incohérentes : La date de fin doit être postérieure au début et dans le futur. ; 400 Périmètre non accepté par une permission du rôle : Ce périmètre ne s'applique pas à toutes les permissions du rôle. ; 401 Pas de session valide ; 403 Pas ADMIN (membre d'équipe compris) : Accès réservé aux administrateurs. ; 403 Son propre compte : Vous ne pouvez pas vous attribuer un rôle. ; 404 Compte introuvable. / Rôle introuvable. ; 409 Compte ADMIN : Ce compte est administrateur : il a déjà tous les droits. ; 409 Compte suspendu ou anonymisé : Ce compte est suspendu ou supprimé : il ne peut pas recevoir de rôle. ; 409 Rôle archivé : Ce rôle a été archivé. ; 409 Même rôle, même périmètre, délégation ouverte : Cette personne a déjà ce rôle sur ce périmètre.
- **Notes** : Journalisé TEAM_DELEGATION_GRANTED. Périmètre REGION accepté seulement si toutes les ressources du rôle filtrent par région (comptes, profils, missions).

### `PUT /api/v1/identite/admin/equipe/delegations/:delegationId`

- **Domaine** : Identité & accès → `identity-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `identite.equipe` : modifier
- **Requête** : DelegationUpdateInput { scope?, endsAt? (null = sans limite) } — au moins un champ
- **Réponse** : { delegation: DelegationDTO }
- **Erreurs** : 400 Corps invalide : Vérifiez les informations de la délégation. (+ fieldErrors) ; 400 Dates incohérentes : La date de fin doit être postérieure au début et dans le futur. ; 400 Périmètre non accepté par une permission du rôle : Ce périmètre ne s'applique pas à toutes les permissions du rôle. ; 401 Pas de session valide ; 403 Pas ADMIN (membre d'équipe compris) : Accès réservé aux administrateurs. ; 404 Délégation introuvable. ; 409 RETIREE ou EXPIREE : Cette délégation est terminée (retirée ou expirée). ; 409 Cette personne a déjà ce rôle sur ce périmètre.
- **Notes** : Journalisé TEAM_DELEGATION_UPDATED (avant → après).

### `POST /api/v1/identite/admin/equipe/delegations/:delegationId/suspension`

- **Domaine** : Identité & accès → `identity-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `identite.equipe` : modifier
- **Requête** : { reason? (≤ 300) }
- **Réponse** : { delegation: DelegationDTO }
- **Erreurs** : 400 Le motif ne doit pas dépasser 300 caractères. ; 401 Pas de session valide ; 403 Pas ADMIN (membre d'équipe compris) : Accès réservé aux administrateurs. ; 404 Délégation introuvable. ; 409 Cette délégation n'est pas active.
- **Notes** : Droits coupés immédiatement. Journalisé TEAM_DELEGATION_SUSPENDED.

### `POST /api/v1/identite/admin/equipe/delegations/:delegationId/retrait`

- **Domaine** : Identité & accès → `identity-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `identite.equipe` : supprimer
- **Requête** : { reason? (≤ 300) }
- **Réponse** : { delegation: DelegationDTO }
- **Erreurs** : 400 Le motif ne doit pas dépasser 300 caractères. ; 401 Pas de session valide ; 403 Pas ADMIN (membre d'équipe compris) : Accès réservé aux administrateurs. ; 404 Délégation introuvable. ; 409 Cette délégation est terminée (retirée ou expirée).
- **Notes** : Droits coupés immédiatement. Journalisé TEAM_DELEGATION_REVOKED.

### `POST /api/v1/identite/admin/equipe/delegations/:delegationId/reprise`

- **Domaine** : Identité & accès → `identity-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `identite.equipe` : modifier
- **Réponse** : { delegation: DelegationDTO }
- **Erreurs** : 401 Pas de session valide ; 403 Pas ADMIN (membre d'équipe compris) : Accès réservé aux administrateurs. ; 404 Délégation introuvable. ; 409 Pas SUSPENDUE : Cette délégation n'est pas suspendue. ; 409 Date de fin passée : Cette délégation est terminée (retirée ou expirée). ; 409 Rôle archivé : Ce rôle a été archivé.
- **Notes** : Journalisé TEAM_DELEGATION_RESUMED.

### `GET /api/v1/identite/moi/droits`

- **Domaine** : Identité & accès → `identity-service`
- **Accès** : connecté
- **Réponse** : MyTeamRightsDTO { superAdmin, permissions: TeamRightDTO[] (vide pour un ADMIN), delegations: DelegationDTO[] (ACTIVE et SUSPENDUE) }
- **Erreurs** : 401 Pas de session valide
- **Notes** : Lu après la connexion : affiche l'espace « Équipe » et ses onglets. Le serveur revérifie chaque route (garde centrale : permission déclarée par la route, sinon 403 « Votre rôle ne permet pas cette action. » ; hors périmètre : 403 « Cet élément est hors du périmètre de votre rôle. »).

### `POST /api/community/cv-submission`

- **Domaine** : Support, notifications & documents → `support-service`
- **Accès** : public
- **Requête** : CvSubmissionInput { fullName lettres 2–80, email (obligatoire), phone sénégalais, speciality ≤ 80, experienceLevel ≤ 60, linkedinUrl? https://…linkedin.com/…, bioSkills? ≤ 2000, cvUrl? (envoi signé par POST /api/v1/contenu/candidatures-cv/signatures), cvFileName? ≤ 160, purpose? CANDIDATURE_SPONTANEE | OFFRE | BENEVOLAT | PARTICIPATION, offerId? (obligatoire si purpose = OFFRE) }
- **Réponse** : 201 { submissionId } — 201 { submissionId, updated: true } si une candidature existe déjà avec ce même e-mail et la même cible (offre, ou objet sans offre)
- **Erreurs** : 400 Requête invalide : `{ error, fieldErrors }` (un message par champ) ; 404 Offre introuvable. ; 409 Cette offre n'accepte plus de candidatures.
- **Notes** : Ouvert aux visiteurs ; userId rattaché si une session est présente. Unicité : e-mail + cible ; une mise à jour garde statut et note.

### `POST /api/v1/contenu/candidatures-cv/signatures`

- **Domaine** : Contenu du site & médias → `content-service`
- **Accès** : public
- **Requête** : CvSignatureInput { size (octets, entier ≥ 1), mimeType: application/pdf, filename? ≤ 255 }
- **Réponse** : MediaSignatureDTO { cloudName, apiKey, timestamp, signature, folder: community_cv, publicId, resourceType: raw, uploadUrl, maxBytes }
- **Erreurs** : 400 Taille du fichier invalide. ; 413 PDF > 10 Mo ; 415 Le CV doit être un fichier PDF. ; 429 Plus de 10 signatures en une heure depuis la même adresse IP ; 503 Clés Cloudinary absentes de la configuration du serveur
- **Notes** : Dépôt de CV sans compte : envoi direct signé comme nouveau.techniques.medias.signer, mais dossier imposé (community_cv, compte principal), PDF seul (10 Mo), signatures limitées par adresse IP. secure_url part ensuite en cvUrl.

### `GET /api/v1/contenu/offres-recrutement`

- **Domaine** : Contenu du site & médias → `content-service`
- **Accès** : public
- **Requête** : ?type= EMPLOI | STAGE | FREELANCE | BENEVOLAT (facultatif)
- **Réponse** : { offers: PublicOfferDTO[] } — PUBLIEE et dans leur délai, plus récemment publiées d'abord
- **Erreurs** : 400 Le filtre « {filtre} » n'est pas valide.

### `GET /api/v1/contenu/admin/offres-recrutement`

- **Domaine** : Contenu du site & médias → `content-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `contenu.recrutement` : lire
- **Requête** : ?status= BROUILLON | PUBLIEE | POURVUE | FERMEE (facultatif)
- **Réponse** : { offers: RecruitmentOfferDTO[] } — toutes, plus récentes d'abord, avec applicationsCount
- **Erreurs** : 400 Le filtre « {filtre} » n'est pas valide. ; 401 Pas de session valide ; 403 Rôle insuffisant ou jeton « Voir comme » (écriture)

### `POST /api/v1/contenu/admin/offres-recrutement`

- **Domaine** : Contenu du site & médias → `content-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `contenu.recrutement` : creer
- **Requête** : recruitmentOfferSchema { title 5–120, type, location 2–80, workMode, description 20–5000, profile 10–3000, deadline? AAAA-MM-JJ ≥ aujourd'hui }
- **Réponse** : 201 { offer: RecruitmentOfferDTO } — BROUILLON
- **Erreurs** : 400 Requête invalide : `{ error, fieldErrors }` (un message par champ) ; 401 Pas de session valide ; 403 Rôle insuffisant ou jeton « Voir comme » (écriture)

### `PUT /api/v1/contenu/admin/offres-recrutement/:id`

- **Domaine** : Contenu du site & médias → `content-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `contenu.recrutement` : modifier
- **Requête** : recruitmentOfferSchema (mêmes règles que la création)
- **Réponse** : { offer: RecruitmentOfferDTO } — statut inchangé
- **Erreurs** : 400 Requête invalide : `{ error, fieldErrors }` (un message par champ) ; 401 Pas de session valide ; 403 Rôle insuffisant ou jeton « Voir comme » (écriture) ; 404 Offre introuvable.

### `PUT /api/v1/contenu/admin/offres-recrutement/:id/statut`

- **Domaine** : Contenu du site & médias → `content-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `contenu.recrutement` : modifier
- **Requête** : offerStatusSchema { status: PUBLIEE | POURVUE | FERMEE }
- **Réponse** : { offer: RecruitmentOfferDTO }
- **Erreurs** : 400 Requête invalide : `{ error, fieldErrors }` (un message par champ) ; 401 Pas de session valide ; 403 Rôle insuffisant ou jeton « Voir comme » (écriture) ; 404 Offre introuvable. ; 409 Passage impossible de « {de} » à « {vers} ». ; 422 La date limite de cette offre est dépassée : modifiez-la avant de la publier.
- **Notes** : Cycle : offerLifecycle (@/domains/contenu). PUBLIEE renseigne publishedAt.

### `GET /api/v1/contenu/admin/candidatures-cv`

- **Domaine** : Contenu du site & médias → `content-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `contenu.talents` : lire
- **Requête** : ?q= (≤ 60) &purpose= &status= &offerId= &page= (≥ 1)
- **Réponse** : { submissions: CvSubmissionDTO[], total, page, pageSize (20) } — plus récentes d'abord
- **Erreurs** : 400 Le filtre « {filtre} » n'est pas valide. ; 401 Pas de session valide ; 403 Rôle insuffisant ou jeton « Voir comme » (écriture)

### `GET /api/v1/contenu/admin/candidatures-cv/:id`

- **Domaine** : Contenu du site & médias → `content-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `contenu.talents` : lire
- **Réponse** : { submission: CvSubmissionDTO, cvDownloadUrl?: string (lien signé du CV, 10 min) }
- **Erreurs** : 401 Pas de session valide ; 403 Rôle insuffisant ou jeton « Voir comme » (écriture) ; 404 Candidature introuvable.

### `PUT /api/v1/contenu/admin/candidatures-cv/:id/statut`

- **Domaine** : Contenu du site & médias → `content-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `contenu.talents` : modifier
- **Requête** : cvDecisionSchema { status: EN_ETUDE | ENTRETIEN | RETENUE | REFUSEE, internalNote? ≤ 2000 (vide = effacée) }
- **Réponse** : { submission: CvSubmissionDTO }
- **Erreurs** : 400 Requête invalide : `{ error, fieldErrors }` (un message par champ) ; 401 Pas de session valide ; 403 Rôle insuffisant ou jeton « Voir comme » (écriture) ; 404 Candidature introuvable. ; 409 Passage impossible de « {de} » à « {vers} ».
- **Notes** : Cycle : cvLifecycle (@/domains/contenu). Statut identique : seule la note change.

### `DELETE /api/v1/contenu/admin/candidatures-cv/:id`

- **Domaine** : Contenu du site & médias → `content-service`
- **Accès** : ADMIN
- **Requête** : { pin: Code PIN de confirmation administrateur (4 chiffres) }
- **Réponse** : { deleted: true }
- **Erreurs** : 400 Requête invalide : `{ error, fieldErrors }` (un message par champ) ; 401 Pas de session valide ; 403 Rôle insuffisant ou jeton « Voir comme » (écriture) ; 404 Candidature introuvable.
- **Notes** : Suppression définitive, incluant le fichier CV lié. Réservée au super-administrateur.

### `GET /api/v1/contenu/visuels`

- **Domaine** : Contenu du site & médias → `content-service`
- **Accès** : public
- **Réponse** : { visuals: SiteVisualDTO[] } — seulement les emplacements remplacés

### `PUT /api/v1/contenu/admin/visuels/:slot`

- **Domaine** : Contenu du site & médias → `content-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `contenu.visuels` : modifier
- **Requête** : siteVisualSchema { url https:// (≤ 2 048), alt? ≤ 200 }
- **Réponse** : { visual: SiteVisualDTO, draft?: VisualDraftDTO (ancien visuel devenu brouillon REMPLACE) }
- **Erreurs** : 400 Emplacement de visuel inconnu. ; 400 Adresse du visuel invalide (https:// attendu). ; 401 Pas de session valide ; 403 Rôle insuffisant ou jeton « Voir comme » (écriture)
- **Notes** : L'ancien remplacement (s'il existe) part dans les brouillons de la personne qui agit : jamais perdu.

### `DELETE /api/v1/contenu/admin/visuels/:slot`

- **Domaine** : Contenu du site & médias → `content-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `contenu.visuels` : modifier
- **Réponse** : { draft: VisualDraftDTO } — visuel retiré, devenu brouillon RETIRE
- **Erreurs** : 400 Emplacement de visuel inconnu. ; 401 Pas de session valide ; 403 Rôle insuffisant ou jeton « Voir comme » (écriture) ; 404 Aucun visuel remplacé à cet emplacement.

### `GET /api/v1/contenu/admin/visuels/brouillons`

- **Domaine** : Contenu du site & médias → `content-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `contenu.visuels` : lire
- **Réponse** : { drafts: VisualDraftDTO[] } — brouillons de la personne connectée, plus récents d'abord
- **Erreurs** : 401 Pas de session valide ; 403 Rôle insuffisant ou jeton « Voir comme » (écriture)

### `POST /api/v1/contenu/admin/visuels/brouillons/:id/restauration`

- **Domaine** : Contenu du site & médias → `content-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `contenu.visuels` : modifier
- **Réponse** : { visual: SiteVisualDTO, draft?: VisualDraftDTO (ancien visuel devenu brouillon REMPLACE) }
- **Erreurs** : 401 Pas de session valide ; 403 Rôle insuffisant ou jeton « Voir comme » (écriture) ; 404 Brouillon introuvable. (inconnu ou brouillon d'une autre personne)

### `POST /api/v1/contenu/admin/visuels/brouillons/:id/suppression-definitive`

- **Domaine** : Contenu du site & médias → `content-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `contenu.corbeille` : supprimer
- **Requête** : { pin } — code PIN de l'ADMIN connecté
- **Réponse** : { deleted: true }
- **Erreurs** : 400 Saisissez votre code PIN pour confirmer la suppression définitive. ; 401 Code PIN incorrect : suppression annulée. (1er au 4e essai) ; 403 Membre de l'équipe : ressource contenu.corbeille réservée au super-administrateur ; 404 Brouillon introuvable. (inconnu ou brouillon d'une autre personne) ; 429 Trop d'essais : réessayez dans 15 minutes. (5e code faux, puis 15 minutes)
- **Notes** : Le vrai serveur supprime aussi le fichier Cloudinary s'il ne sert plus à aucun emplacement ni brouillon.

### `POST /api/v1/intelligence/discovery`

- **Domaine** : Intelligence commerciale → `intelligence-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `intelligence.prospects` : lire
- **Requête** : intelligenceDiscoverySearchSchema { city, category, limit? (1–50, défaut 20) }
- **Réponse** : { candidates, sources, searchedAt, attribution } — date de lancement, résultats publics à vérifier et état explicite des fournisseurs
- **Erreurs** : 401 Pas de session valide ; 403 Rôle autre qu'ADMIN, ou session « Voir comme » ; 400 Ville, catégorie ou limite invalide. ; 503 Source publique indisponible.

### `GET /api/v1/intelligence/discovery/daily-candidates`

- **Domaine** : Intelligence commerciale → `intelligence-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `intelligence.prospects` : lire
- **Réponse** : { candidates: IntelligenceDailyCandidateDTO[] } — suggestions issues de sources publiques et à valider
- **Erreurs** : 401 Pas de session valide ; 403 Rôle autre qu'ADMIN, ou session « Voir comme »

### `PATCH /api/v1/intelligence/discovery/daily-candidates/:id/dismiss`

- **Domaine** : Intelligence commerciale → `intelligence-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `intelligence.prospects` : modifier
- **Réponse** : { success: true, candidate: IntelligenceDailyCandidateDTO }
- **Erreurs** : 401 Pas de session valide ; 403 Rôle autre qu'ADMIN, ou session « Voir comme » ; 404 Candidat quotidien introuvable.

### `PATCH /api/v1/intelligence/discovery/daily-candidates/:id/imported`

- **Domaine** : Intelligence commerciale → `intelligence-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `intelligence.prospects` : modifier
- **Réponse** : { success: true, candidate: IntelligenceDailyCandidateDTO } — après ajout manuel au CRM
- **Erreurs** : 401 Pas de session valide ; 403 Rôle autre qu'ADMIN, ou session « Voir comme » ; 404 Candidat quotidien introuvable.

### `GET /api/v1/intelligence/prospects/:id/monitoring`

- **Domaine** : Intelligence commerciale → `intelligence-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `intelligence.prospects` : lire
- **Réponse** : { monitoring: IntelligenceProspectMonitoringDTO | null } — veille quotidienne gratuite, valeurs sans mise à jour automatique
- **Erreurs** : 401 Pas de session valide ; 403 Rôle autre qu'ADMIN, ou session « Voir comme » ; 404 Prospect introuvable.

### `PATCH /api/v1/intelligence/prospects/:id/monitoring/review`

- **Domaine** : Intelligence commerciale → `intelligence-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `intelligence.prospects` : modifier
- **Réponse** : { monitoring: IntelligenceProspectMonitoringDTO } — marque les changements comme consultés sans modifier le prospect
- **Erreurs** : 401 Pas de session valide ; 403 Rôle autre qu'ADMIN, ou session « Voir comme » ; 404 Prospect introuvable.

### `PATCH /api/v1/intelligence/prospects/:id/status`

- **Domaine** : Intelligence commerciale → `intelligence-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `intelligence.prospects` : modifier
- **Requête** : { status: ProspectStatus }
- **Réponse** : { prospect: IntelligenceProspectDTO }
- **Erreurs** : 400 Cette transition de statut n'est pas autorisée. ; 401 Pas de session valide ; 403 Rôle autre qu'ADMIN, ou session « Voir comme » ; 404 Prospect introuvable.

### `GET /api/v1/intelligence/prospects/statistics`

- **Domaine** : Intelligence commerciale → `intelligence-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `intelligence.prospects` : lire
- **Réponse** : { statistics: IntelligenceProspectStatisticsDTO }
- **Erreurs** : 401 Pas de session valide ; 403 Rôle autre qu'ADMIN, ou session « Voir comme »

### `PATCH /api/v1/intelligence/prospects/:id/next-action`

- **Domaine** : Intelligence commerciale → `intelligence-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `intelligence.prospects` : modifier
- **Requête** : { nextAction: string, nextActionAt?: date-time }
- **Réponse** : { prospect: IntelligenceProspectDTO }
- **Erreurs** : 400 La prochaine action est invalide. ; 401 Pas de session valide ; 403 Rôle autre qu'ADMIN, ou session « Voir comme » ; 404 Prospect introuvable.

### `GET /api/v1/intelligence/prospects/:id/activities`

- **Domaine** : Intelligence commerciale → `intelligence-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `intelligence.prospects` : lire
- **Réponse** : { activities: IntelligenceProspectActivityDTO[] }
- **Erreurs** : 401 Pas de session valide ; 403 Rôle autre qu'ADMIN, ou session « Voir comme » ; 404 Prospect introuvable.

### `POST /api/v1/intelligence/prospects/:id/activities`

- **Domaine** : Intelligence commerciale → `intelligence-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `intelligence.prospects` : creer
- **Requête** : { type: CALL | EMAIL | MEETING | NOTE | QUOTE | PAYMENT, title: string, detail?: string }
- **Réponse** : { activity: IntelligenceProspectActivityDTO }
- **Erreurs** : 400 Type ou contenu d'activité invalide. ; 401 Pas de session valide ; 403 Rôle autre qu'ADMIN, ou session « Voir comme » ; 404 Prospect introuvable.

### `GET /api/v1/intelligence/prospects/:id/analyses`

- **Domaine** : Intelligence commerciale → `intelligence-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `intelligence.prospects` : lire
- **Réponse** : { analyses: IntelligenceProspectAnalysisDTO[] }
- **Erreurs** : 401 Pas de session valide ; 403 Rôle autre qu'ADMIN, ou session « Voir comme » ; 404 Prospect introuvable.

### `POST /api/v1/intelligence/prospects/:id/analyses`

- **Domaine** : Intelligence commerciale → `intelligence-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `intelligence.prospects` : creer
- **Réponse** : { analysis: IntelligenceProspectAnalysisDTO } — hypothèses à faire valider
- **Erreurs** : 401 Pas de session valide ; 403 Rôle autre qu'ADMIN, ou session « Voir comme » ; 404 Prospect introuvable.

### `PATCH /api/v1/intelligence/prospects/:id/analyses/:analysisId/validation`

- **Domaine** : Intelligence commerciale → `intelligence-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `intelligence.prospects` : modifier
- **Requête** : { humanValidated: boolean }
- **Réponse** : { analysis: IntelligenceProspectAnalysisDTO } — validation attribuée à l'admin authentifié
- **Erreurs** : 400 La décision de validation est invalide. ; 401 Pas de session valide ; 403 Rôle autre qu'ADMIN, ou session « Voir comme » ; 404 Prospect ou analyse introuvable.

### `GET /api/v1/intelligence/prospects`

- **Domaine** : Intelligence commerciale → `intelligence-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `intelligence.prospects` : lire
- **Requête** : ?status?= ProspectStatus & sector?=≤ 200 & city?=≤ 80 & search?=≤ 200 & overdue?=boolean & page?=≥ 1 & limit?=1–100 (défaut 20)
- **Réponse** : { prospects: IntelligenceProspectDTO[], total: number } — total avant pagination
- **Erreurs** : 401 Pas de session valide ; 403 Rôle autre qu'ADMIN, ou session « Voir comme » ; 400 Un filtre ou la pagination est invalide.

### `POST /api/v1/intelligence/prospects`

- **Domaine** : Intelligence commerciale → `intelligence-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `intelligence.prospects` : creer
- **Requête** : intelligenceProspectCreateSchema { name, sector?, city?, address?, websiteUrl?, phone?, nextAction?, nextActionAt?, ownerUserId? }
- **Réponse** : 201 { prospect: IntelligenceProspectDTO } — statut NOUVEAU
- **Erreurs** : 400 Un champ est invalide. ; 401 Pas de session valide ; 403 Rôle autre qu'ADMIN, ou session « Voir comme » ; 409 Ce prospect existe déjà pour cette ville ou ce téléphone.

### `GET /api/v1/intelligence/prospects/:id/sources`

- **Domaine** : Intelligence commerciale → `intelligence-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `intelligence.sources` : lire
- **Requête** : Identifiant prospect dans le chemin
- **Réponse** : { sources: IntelligenceSourceDTO[] }
- **Erreurs** : 401 Pas de session valide ; 403 Rôle autre qu'ADMIN, ou session « Voir comme » ; 404 Prospect introuvable.

### `POST /api/v1/intelligence/prospects/:id/sources`

- **Domaine** : Intelligence commerciale → `intelligence-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `intelligence.sources` : creer
- **Requête** : intelligenceSourceCreateSchema { type, url?, title?, excerpt?, publisher?, publishedAt?, accessedAt }
- **Réponse** : 201 { source: IntelligenceSourceDTO }
- **Erreurs** : 400 La source ou sa date est invalide. ; 401 Pas de session valide ; 403 Rôle autre qu'ADMIN, ou session « Voir comme » ; 404 Prospect introuvable.

### `GET /api/v1/intelligence/prospects/:id/evidences`

- **Domaine** : Intelligence commerciale → `intelligence-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `intelligence.preuves` : lire
- **Requête** : Identifiant prospect dans le chemin
- **Réponse** : { evidences: IntelligenceEvidenceDTO[] }
- **Erreurs** : 401 Pas de session valide ; 403 Rôle autre qu'ADMIN, ou session « Voir comme » ; 404 Prospect introuvable.

### `POST /api/v1/intelligence/prospects/:id/evidences`

- **Domaine** : Intelligence commerciale → `intelligence-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `intelligence.preuves` : creer
- **Requête** : intelligenceEvidenceCreateSchema { sourceId, claimType, statement, status, confidence }
- **Réponse** : 201 { evidence: IntelligenceEvidenceDTO }
- **Erreurs** : 400 La preuve est incohérente ou un fait vérifié n'est pas confirmé. ; 401 Pas de session valide ; 403 Rôle autre qu'ADMIN, ou session « Voir comme » ; 404 Prospect ou source introuvable.

### `GET /api/v1/intelligence/analytics/outcomes`

- **Domaine** : Intelligence commerciale → `intelligence-service`
- **Accès** : ADMIN
- **Permission d'équipe** : `intelligence.prospects` : lire
- **Réponse** : { analytics: IntelligenceOutcomeAnalyticsDTO } — résultats GAGNE/PERDU agrégés par secteur et ville, avec intervalle d'incertitude à 95 %
- **Erreurs** : 401 Pas de session valide ; 403 Rôle autre qu'ADMIN, ou session « Voir comme »

Types (`AccountDTO`, `SessionDTO`, `ProfileRowDTO`, `UploadResultDTO`, `ProductDTO`…) : `src/services/api/contract/types.ts`.
Règles des médias : `src/services/api/contract/media.ts`.

## À spécifier par domaine (appelés aujourd'hui par le frontend)

Chaque agent de domaine : compléter l'entrée (requête, réponse, erreurs) dans `endpoints.ts`, créer `endpoints/<domaine>.ts`, migrer les fichiers listés, puis relancer `npm run contract`.

### a. Devis, contact, communauté, partenaires, documents, IA, notifications (0)

| Méthode | Chemin | Accès | Appelé par | Notes |
| --- | --- | --- | --- | --- |


### b. Boutique, marketplace multi-vendeurs, panier, espace vendeur, réservations (0)

| Méthode | Chemin | Accès | Appelé par | Notes |
| --- | --- | --- | --- | --- |


### c. Academy, espace formateur, certificats (0)

| Méthode | Chemin | Accès | Appelé par | Notes |
| --- | --- | --- | --- | --- |


### d. Espace client, espace prestataire (0)

| Méthode | Chemin | Accès | Appelé par | Notes |
| --- | --- | --- | --- | --- |


### e. Ambassadeurs (0)

| Méthode | Chemin | Accès | Appelé par | Notes |
| --- | --- | --- | --- | --- |


### f. Administration (0)

| Méthode | Chemin | Accès | Appelé par | Notes |
| --- | --- | --- | --- | --- |

