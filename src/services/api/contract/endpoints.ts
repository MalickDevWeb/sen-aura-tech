/**
 * Registre déclaratif de l'API SEN AURA TECH — LA spécification que le backend Rust implémente
 * et que le faux serveur (mode démo) simule. `API_CONTRACT.md` en est la version lisible.
 *
 * Conventions communes à toutes les routes :
 * - Corps JSON. Réponse `{ success: true, ...données }` ou `{ success: false, error: "message en français" }`.
 * - Auth : `Authorization: Bearer <jeton>` (jeton gardé en mémoire) ou cookie de session httpOnly (même origine).
 * - `auth` : "public" | "user" (toute session valide) | liste de rôles (l'ADMIN passe toujours).
 * - Jeton « Voir comme » (`readOnly`) : toute méthode autre que GET → 403 (sauf POST /api/auth/logout).
 * - 401 = pas de session valide ; 403 = rôle / propriétaire / lecture seule ; 404 = introuvable ;
 *   409 = conflit (doublon) ; 413 = trop volumineux ; 415 = type de fichier refusé.
 * - Cloisonnement : chaque utilisateur ne lit / modifie que SES données (vendeur → ses produits et les
 *   commandes qui les contiennent ; formateur → ses formations ; client / pro / ambassadeur / partenaire → les
 *   leurs). L'admin voit tout.
 *
 * `status` : "done" = contrat figé + simulé ; "todo" = appelé par le frontend, à spécifier/simuler par l'agent
 * du domaine indiqué dans `owner` (puis migrer les appels de ses features vers `endpoints/<domaine>.ts`).
 */
import type { UserRole } from "./types";

export type EndpointAuth = "public" | "user" | UserRole[];

export type EndpointOwner =
  | "socle"
  | "a-devis-contact-communaute-partenaires-documents-ia"
  | "b-boutique-marketplace-vendeur"
  | "c-academy-formateur"
  | "d-client-prestataire"
  | "e-ambassadeurs"
  | "f-admin";

export interface EndpointError {
  status: number;
  when: string;
}

export interface EndpointSpec {
  id: string;
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  path: string;
  auth: EndpointAuth;
  /** Forme du corps / des paramètres (types de `contract/types.ts` ou description). */
  request?: string;
  /** Forme de la réponse en cas de succès (hors `success: true`). */
  response?: string;
  errors?: EndpointError[];
  notes?: string;
  status: "done" | "todo";
  owner: EndpointOwner;
  /** Fichiers du frontend qui appellent encore la route directement (à migrer). */
  usedBy?: string[];
}

const E401: EndpointError = { status: 401, when: "Pas de session valide" };
const E403_ROLE: EndpointError = { status: 403, when: "Rôle insuffisant ou jeton « Voir comme » (écriture)" };

/* ================================================================== */
/* SOCLE — contrat figé et simulé                                      */
/* ================================================================== */

const FOUNDATION: EndpointSpec[] = [
  {
    id: "auth.verifyPin",
    method: "POST",
    path: "/api/auth/verify-pin",
    auth: "public",
    request: "{ phone: string (9 chiffres ou +221…), pin: string (4–6 chiffres) }",
    response: "{ account: AccountDTO, token: string } + cookie de session",
    errors: [
      { status: 400, when: "Téléphone ou PIN manquant" },
      { status: 401, when: "PIN incorrect" },
      { status: 403, when: "Compte suspendu, ou bloqué 15 min après 5 échecs" },
      { status: 404, when: "Numéro sans compte (« Ce numéro n'a pas encore de compte configuré. »)" },
    ],
    notes: "Le jeton porte { sub, role, activeProfile, exp }. Le frontend le garde en mémoire uniquement.",
    status: "done",
    owner: "socle",
  },
  {
    id: "auth.session",
    method: "GET",
    path: "/api/auth/session",
    auth: "public",
    request: "Cookie de session uniquement",
    response: "SessionDTO { account, token, activeProfile, readOnly?, impersonatedBy?, expiresAt? }",
    errors: [{ status: 401, when: "Pas de cookie ou cookie invalide/expiré (le cookie est alors effacé)" }],
    notes: "Restauration après rechargement : le serveur relit le cookie httpOnly et rend le jeton.",
    status: "done",
    owner: "socle",
  },
  {
    id: "auth.logout",
    method: "POST",
    path: "/api/auth/logout",
    auth: "public",
    response: "{}",
    notes: "Efface le cookie de session. Autorisé même en lecture seule.",
    status: "done",
    owner: "socle",
  },
  {
    id: "auth.updatePin",
    method: "POST",
    path: "/api/auth/update-pin",
    auth: "user",
    request: "pinUpdateSchema : { currentPin: 4 chiffres, newPin: 4 chiffres, pas de suite triviale (1111, 1234…), différent de l'actuel } → 400 + fieldErrors",
    response: "{ message }",
    errors: [{ status: 400, when: "Champs manquants, format, ou nouveau = ancien" }, { status: 401, when: "PIN actuel incorrect" }, E401],
    status: "done",
    owner: "socle",
  },
  {
    id: "auth.checkUniqueness",
    method: "POST",
    path: "/api/auth/check-uniqueness",
    auth: "public",
    request: "{ phone: string, email?: string }",
    response: "{ available: boolean, isPhoneTaken: boolean, isEmailTaken: boolean }",
    status: "done",
    owner: "socle",
  },
  {
    id: "auth.register",
    method: "POST",
    path: "/api/db/users/sync",
    auth: "public",
    request: "{ user: { fullName, phone, email?, role, region }, pin } — visiteur ; { user: { id, …champs } } — connecté",
    response: "Visiteur : 201 { user: AccountDTO, account: AccountDTO, token } + cookie. Connecté : { user: AccountDTO }",
    errors: [
      { status: 400, when: "Données manquantes / nom absent" },
      { status: 401, when: "Visiteur sans numéro valide ou PIN" },
      { status: 403, when: "Utilisateur non admin modifiant un autre compte" },
      { status: 404, when: "Compte à modifier introuvable" },
      { status: 409, when: "Numéro ou email déjà utilisé (inscription)" },
    ],
    notes:
      "Inscription : rôle demandé accepté parmi CLIENT / PROFESSIONAL / VENDEUR / FORMATEUR (jamais ADMIN ni AMBASSADOR) ; " +
      "un rôle pro démarre EN_ATTENTE (proApproved=false) avec un profil PENDING. Un utilisateur ne modifie que nom / email / région ; " +
      "l'admin peut tout modifier (rôle, statut pro, PIN). Email jamais inventé : vide si non fourni. " +
      "Écart avec l'ancien backend Express : 409 (au lieu de 401) pour un numéro déjà inscrit ; rôle pro conservé (au lieu de forcé CLIENT). " +
      "Nom de route hérité : un futur `POST /api/auth/register` + `PATCH /api/users/:id` serait plus clair.",
    status: "done",
    owner: "socle",
  },
  {
    id: "profiles.list",
    method: "GET",
    path: "/api/profiles",
    auth: "user",
    response: "{ profiles: ProfileRowDTO[] } (profils de l'utilisateur, abonnements du plus récent au plus ancien)",
    errors: [E401],
    status: "done",
    owner: "socle",
  },
  {
    id: "profiles.requestActivation",
    method: "POST",
    path: "/api/profiles",
    auth: "user",
    request: "ProfileActivationRequestDTO { profile: { profileType: VENDEUR|PROFESSIONAL|FORMATEUR|AMBASSADOR, … }, subscription: { planId, planName, … } }",
    response: "201 { profile: ProfileRowDTO, subscription: ProfileSubscriptionRowDTO }",
    errors: [{ status: 400, when: "CLIENT/ADMIN, type inconnu, formule invalide" }, E401],
    notes: "Le profil reste PENDING et l'abonnement PENDING_PAYMENT jusqu'à validation par l'admin (jamais de faux « payé »).",
    status: "done",
    owner: "socle",
  },
  {
    id: "profiles.switch",
    method: "POST",
    path: "/api/profiles/:id/switch",
    auth: "user",
    request: ":id = id d'un profil de l'utilisateur, ou \"CLIENT\", ou le rôle principal du compte",
    response: "{ activeProfile: ProfileType, profile: ProfileRowDTO | null, token } + cookie mis à jour",
    errors: [{ status: 403, when: "Profil d'un autre utilisateur, non ACTIVE ou sans abonnement ACTIVE/TRIAL" }, E401],
    notes: "Le nouveau jeton porte role = activeProfile = profil choisi ; la session rechargée garde ce profil.",
    status: "done",
    owner: "socle",
  },
  {
    id: "config.get",
    method: "GET",
    path: "/api/config",
    auth: "public",
    response: "{ config: SystemConfig | null } (null = valeurs par défaut du frontend)",
    notes: "Configuration GLOBALE du site (textes, contacts, cofondateurs, vitrine, maintenance) : identique pour tous les visiteurs.",
    status: "done",
    owner: "socle",
  },
  {
    id: "config.save",
    method: "PUT",
    path: "/api/admin/config",
    auth: ["ADMIN"],
    request: "{ config: SystemConfig }",
    response: "{ updatedAt: string }",
    errors: [{ status: 400, when: "Config absente ou non objet" }, { status: 413, when: "> 1 Mo" }, E401, E403_ROLE],
    status: "done",
    owner: "socle",
  },
  {
    id: "health.get",
    method: "GET",
    path: "/api/health",
    auth: "public",
    response: "{ service, mode?: 'mock'|'http', databaseConfigured: boolean, timestamp }",
    status: "done",
    owner: "socle",
  },
  {
    id: "catalog.products",
    method: "GET",
    path: "/api/db/products",
    auth: "public",
    response: "{ products: ProductDTO[] } — produits PUBLIÉS de tous les vendeurs (vendorId, vendorName)",
    notes: "Lecture publique uniquement ; écritures = domaine b.",
    status: "done",
    owner: "socle",
    usedBy: ["features/shop/api/boutique.api.ts", "features/shop/hooks/useBoutique.ts", "features/account/hooks/useDashboardData.ts"],
  },
  {
    id: "catalog.courses",
    method: "GET",
    path: "/api/courses",
    auth: "public",
    response: "{ courses: CourseDTO[], count } — formations PUBLIÉES (alias GET /api/db/courses)",
    status: "done",
    owner: "socle",
    usedBy: ["features/academy/api/academy.api.ts", "features/account/hooks/useDashboardData.ts"],
  },
  {
    id: "catalog.providers",
    method: "GET",
    path: "/api/db/providers",
    auth: "public",
    response: "{ providers: ProfessionalDTO[] }",
    status: "done",
    owner: "socle",
    usedBy: ["features/marketplace/api/marketplace.api.ts", "features/account/hooks/useDashboardData.ts"],
  },
  {
    id: "media.upload",
    method: "POST",
    path: "/api/upload",
    auth: "user",
    request: "{ file: data URL base64, filename, folder (liste MEDIA_FOLDERS), resourceType: image|video|auto }",
    response: "UploadResultDTO { secure_url, public_id, format, bytes, original_filename, resource_type }",
    errors: [
      { status: 400, when: "Fichier non data URL ou dossier non autorisé" },
      { status: 413, when: "Image > 10 Mo, vidéo > 50 Mo, PDF > 20 Mo" },
      { status: 415, when: "Type non accepté (jpeg/png/webp/gif, mp4/webm/quicktime, pdf)" },
      E401,
    ],
    notes: "Règles dans contract/media.ts. Mode démo : data URL (≤ 600 Ko, persistée) ou URL d'objet (jusqu'au rechargement).",
    status: "done",
    owner: "socle",
  },
  {
    id: "media.config",
    method: "GET",
    path: "/api/upload/config",
    auth: "public",
    response: "{ configured: boolean, cloudName?, provider }",
    status: "done",
    owner: "socle",
  },
];

/* ================================================================== */
/* À FAIRE par les agents de domaine (appelés aujourd'hui par le front) */
/* ================================================================== */

const todo = (owner: EndpointOwner, method: EndpointSpec["method"], path: string, auth: EndpointAuth, usedBy: string[], notes?: string): EndpointSpec => ({
  id: `${owner.split("-")[0]}:${method} ${path}`,
  method,
  path,
  auth,
  usedBy,
  notes,
  status: "todo",
  owner,
});

const A = "a-devis-contact-communaute-partenaires-documents-ia" as const;
const B = "b-boutique-marketplace-vendeur" as const;
const C = "c-academy-formateur" as const;
const D = "d-client-prestataire" as const;
const AMB = "e-ambassadeurs" as const;
const F = "f-admin" as const;

const TODO: EndpointSpec[] = [
  // a. Devis, contact, communauté, partenaires, documents, IA, notifications
  todo(A, "POST", "/api/quotes/submit", "user", ["features/quotes/components/QuoteModal.tsx", "shared/state/store.ts"]),
  todo(A, "GET", "/api/quotes", "user", ["features/client/hooks/useClientRemoteSync.ts"], "Client : ses devis ; admin : tous."),
  todo(A, "GET", "/api/db/quotes", ["ADMIN"], ["shared/state/store.ts"]),
  todo(A, "PUT", "/api/quotes/:id/proposal", ["ADMIN"], ["shared/state/store.ts"]),
  todo(A, "PUT", "/api/quotes/:id/decision", "user", ["features/client/components/tabs/ClientQuotesTab.tsx"], "Propriétaire du devis uniquement."),
  todo(A, "DELETE", "/api/quotes/:id", "user", ["shared/state/store.ts"]),
  todo(A, "POST", "/api/community/cv-submission", "public", ["features/community/components/CvSubmissionModal.tsx"]),
  todo(A, "POST", "/api/partners/apply", "public", ["features/partners/components/RegisterPartnerModal.tsx"], "Pas de rôle PARTENAIRE dans UserRole : à trancher (compte TEST Partenaire = CLIENT + fiche partenaire)."),
  todo(A, "POST", "/api/invoices/generate", "user", ["features/documents/components/OfficialInvoiceModal.tsx"]),
  todo(A, "POST", "/api/documents/archive", "user", ["services/documents/pdfGenerator.ts"]),
  todo(A, "POST", "/api/email/send", ["ADMIN"], ["features/documents/components/OfficialInvoiceModal.tsx", "features/auth/services/securityPinService.ts"]),
  todo(A, "POST", "/api/whatsapp/send-template", ["ADMIN"], ["features/auth/services/securityPinService.ts"]),
  todo(A, "POST", "/api/notifications/pro-receipt", "public", ["features/auth/services/securityPinService.ts"]),
  todo(A, "POST", "/api/ai/chat", "public", ["features/ai-assistant/components/AIAssistantDrawer.tsx"], "Mode démo : réponses simulées clairement marquées « mode démo »."),
  todo(A, "GET", "/api/tickets", "user", ["features/client/hooks/useClientRemoteSync.ts", "features/admin/hooks/useAdminData.ts"]),
  todo(A, "POST", "/api/tickets", "user", ["features/client/components/tabs/ClientMessagesTab.tsx"]),

  // b. Boutique, marketplace multi-vendeurs, panier, espace vendeur, réservations
  todo(B, "POST", "/api/checkout/process", "user", ["features/shop/components/CartDrawer.tsx"], "Paiement Wave/OM simulé : EN_ATTENTE → PAYÉ par action admin, jamais de faux « payé »."),
  todo(B, "POST", "/api/db/orders", "user", ["shared/state/store.ts"]),
  todo(B, "GET", "/api/db/orders", ["ADMIN"], ["shared/state/store.ts", "features/account/hooks/useDashboardData.ts"]),
  todo(B, "GET", "/api/vendor/products", ["VENDEUR"], ["features/seller/hooks/useVendorSpace.ts", "features/account/hooks/useDashboardData.ts"], "Uniquement les produits du vendeur connecté."),
  todo(B, "POST", "/api/vendor/products", ["VENDEUR"], ["features/seller/components/VendorProductUploadForm.tsx"]),
  todo(B, "PUT", "/api/vendor/products/:id", ["VENDEUR"], ["features/seller/components/VendorProductUploadForm.tsx", "features/seller/hooks/useVendorSpace.ts"], "403 si le produit appartient à un autre vendeur."),
  todo(B, "DELETE", "/api/vendor/products/:id", ["VENDEUR"], ["features/seller/hooks/useVendorSpace.ts"]),
  todo(B, "GET", "/api/vendor/orders", ["VENDEUR"], ["features/seller/hooks/useVendorSpace.ts", "features/account/hooks/useDashboardData.ts"], "Commandes contenant au moins un produit du vendeur (lignes des autres vendeurs masquées)."),
  todo(B, "PUT", "/api/vendor/orders/:id/status", ["VENDEUR"], ["features/seller/hooks/useVendorSpace.ts"]),
  todo(B, "GET", "/api/vendor/profile", ["VENDEUR"], ["features/seller/components/VendeurProfileEditor.tsx"]),
  todo(B, "POST", "/api/vendor/profile", ["VENDEUR"], ["features/seller/components/VendeurProfileEditor.tsx"]),
  todo(B, "POST", "/api/marketplace/book", "user", ["features/marketplace/api/marketplace.api.ts"]),
  todo(B, "POST", "/api/db/bookings", "user", ["shared/state/store.ts"]),
  todo(B, "GET", "/api/db/bookings", ["ADMIN"], ["shared/state/store.ts"]),
  todo(B, "POST", "/api/db/products", ["ADMIN"], ["features/admin/components/tabs/AdminShopTab.tsx"]),
  todo(B, "PUT", "/api/db/products/:id", ["ADMIN"], ["features/admin/components/tabs/AdminShopTab.tsx"]),
  todo(B, "DELETE", "/api/db/products/:id", ["ADMIN"], ["features/admin/components/tabs/AdminShopTab.tsx"]),

  // c. Academy, espace formateur, certificats
  todo(C, "POST", "/api/courses/enroll", "user", ["features/academy/api/academy.api.ts"]),
  todo(C, "GET", "/api/certificates/verify/:certificateId", "public", ["features/academy/api/academy.api.ts"]),
  todo(C, "POST", "/api/trainer/courses", ["FORMATEUR"], ["features/trainer/components/FormateurCourseUploadForm.tsx"], "Le formateur ne gère que SES formations (GET /api/trainer/courses à ajouter côté front si besoin)."),
  todo(C, "PUT", "/api/trainer/courses/:id", ["FORMATEUR"], ["features/trainer/components/FormateurCourseUploadForm.tsx"]),
  todo(C, "DELETE", "/api/trainer/courses/:id", ["FORMATEUR"], ["features/trainer/components/FormateurDashboard.tsx"]),
  todo(C, "POST", "/api/courses", ["ADMIN"], ["features/admin/components/tabs/AdminAcademyTab.tsx"]),
  todo(C, "PUT", "/api/courses/:id", ["ADMIN"], ["features/admin/components/tabs/AdminAcademyTab.tsx"]),
  todo(C, "DELETE", "/api/courses/:id", ["ADMIN"], ["features/admin/components/tabs/AdminAcademyTab.tsx"]),

  // d. Espace client, espace prestataire
  todo(D, "GET", "/api/client/orders", "user", ["features/client/hooks/useClientRemoteSync.ts"], "Commandes de l'utilisateur connecté uniquement."),
  todo(D, "GET", "/api/pro/profile", "user", ["features/provider/components/ProProfileEditor.tsx", "features/provider/hooks/useProDashboard.ts"]),
  todo(D, "POST", "/api/pro/profile", ["PROFESSIONAL"], ["features/provider/components/ProProfileEditor.tsx"]),
  todo(D, "PUT", "/api/pro/profile", ["PROFESSIONAL"], ["features/provider/hooks/useProDashboard.ts"]),
  todo(D, "POST", "/api/db/providers/sync", "user", ["features/provider/components/ProProfileEditor.tsx"]),
  todo(D, "GET", "/api/pro/missions", ["PROFESSIONAL"], ["features/provider/hooks/useProDashboard.ts"]),
  todo(D, "POST", "/api/pro/missions/:id/accept", ["PROFESSIONAL"], ["features/provider/hooks/useProDashboard.ts"]),
  todo(D, "PUT", "/api/pro/missions/:id/status", ["PROFESSIONAL"], ["features/provider/hooks/useProDashboard.ts"]),
  todo(D, "GET", "/api/pro/stats", ["PROFESSIONAL"], ["features/provider/hooks/useProDashboard.ts"]),
  todo(D, "GET", "/api/pro/earnings", ["PROFESSIONAL"], ["features/provider/hooks/useProDashboard.ts"]),
  todo(D, "POST", "/api/pro/payouts/request", ["PROFESSIONAL"], ["features/provider/hooks/useProDashboard.ts"]),
  todo(D, "GET", "/api/pro/bookings", ["PROFESSIONAL"], ["features/account/hooks/useDashboardData.ts"]),
  todo(D, "GET", "/api/pro/portfolio", ["PROFESSIONAL"], ["features/provider/components/ProPortfolioManager.tsx"], "Paramètre ?proId= pour la vue publique / admin."),
  todo(D, "POST", "/api/pro/portfolio", ["PROFESSIONAL"], ["features/provider/components/ProPortfolioUploadForm.tsx"]),
  todo(D, "PUT", "/api/pro/portfolio/:id", ["PROFESSIONAL"], ["features/provider/components/ProPortfolioUploadForm.tsx", "features/provider/components/ProPortfolioManager.tsx"]),
  todo(D, "DELETE", "/api/pro/portfolio/:id", ["PROFESSIONAL"], ["features/provider/components/ProPortfolioManager.tsx"]),

  // e. Ambassadeurs
  todo(AMB, "POST", "/api/ambassadors/apply", "public", ["features/ambassadors/application/hooks/useAmbassadorApplication.ts"]),
  todo(AMB, "GET", "/api/ambassadors/me", "user", ["features/ambassadors/portal/hooks/useAmbassador.ts"]),
  todo(AMB, "GET", "/api/ambassadors/prospects/:ambassadorCode", "user", ["features/ambassadors/portal/api/ambassador.api.ts"], "Ambassadeur : ses prospects uniquement."),
  todo(AMB, "POST", "/api/ambassadors/prospects", "user", ["features/ambassadors/portal/api/ambassador.api.ts", "features/ambassadors/admin/api/ambassador-admin.api.ts"]),
  todo(AMB, "GET", "/api/ambassadors/commissions/:ambassadorCode", "user", ["features/ambassadors/portal/api/ambassador.api.ts"]),
  todo(AMB, "GET", "/api/ambassadors/leaderboard", "user", ["features/ambassadors/portal/api/ambassador.api.ts"]),
  todo(AMB, "POST", "/api/ambassadors/payouts/request", "user", ["features/ambassadors/portal/api/ambassador.api.ts"]),
  todo(AMB, "GET", "/api/ambassadors/applications", ["ADMIN"], ["features/ambassadors/admin/api/ambassador-admin.api.ts"]),
  todo(AMB, "POST", "/api/ambassadors/applications/:id/status", ["ADMIN"], ["features/ambassadors/admin/api/ambassador-admin.api.ts"]),
  todo(AMB, "GET", "/api/ambassadors/prospects", ["ADMIN"], ["features/ambassadors/admin/api/ambassador-admin.api.ts"]),
  todo(AMB, "PUT", "/api/ambassadors/prospects/:id/status", ["ADMIN"], ["features/ambassadors/admin/api/ambassador-admin.api.ts"]),
  todo(AMB, "GET", "/api/ambassadors/commissions", ["ADMIN"], ["features/ambassadors/admin/api/ambassador-admin.api.ts"]),
  todo(AMB, "GET", "/api/ambassadors/payouts", ["ADMIN"], ["features/ambassadors/admin/api/ambassador-admin.api.ts"]),
  todo(AMB, "POST", "/api/ambassadors/payouts/:id/process", ["ADMIN"], ["features/ambassadors/admin/api/ambassador-admin.api.ts"]),
  todo(AMB, "GET", "/api/ambassadors/stats", ["ADMIN"], ["features/ambassadors/admin/api/ambassador-admin.api.ts"]),

  // f. Admin
  todo(F, "GET", "/api/db/users", ["ADMIN"], ["features/account/hooks/useDashboardData.ts"]),
  todo(F, "PUT", "/api/admin/users/:id", ["ADMIN"], ["features/admin/components/tabs/AdminUsersTab.tsx"]),
  todo(F, "DELETE", "/api/admin/users/:id", ["ADMIN"], ["features/admin/components/tabs/AdminUsersTab.tsx"]),
  todo(F, "PUT", "/api/admin/users/:phone/status", ["ADMIN"], ["features/auth/services/securityPinService.ts"]),
  todo(F, "POST", "/api/admin/users/reset-pin", ["ADMIN"], ["features/auth/services/securityPinService.ts"]),
  todo(F, "GET", "/api/admin/profiles", ["ADMIN"], ["features/admin/hooks/useAdminData.ts"]),
  todo(F, "PUT", "/api/admin/profiles/:id/status", ["ADMIN"], ["features/admin/hooks/useAdminData.ts"], "Validation d'un profil pro : passe l'abonnement PENDING_PAYMENT → ACTIVE."),
  todo(F, "DELETE", "/api/admin/profiles/:id", ["ADMIN"], ["features/admin/hooks/useAdminData.ts"]),
  todo(F, "GET", "/api/admin/security/blocked-ips", ["ADMIN"], ["features/admin/components/SecurityFirewallPanel.tsx"]),
  todo(F, "GET", "/api/admin/security/settings", ["ADMIN"], ["features/admin/components/SecurityFirewallPanel.tsx"]),
  todo(F, "POST", "/api/admin/security/settings", ["ADMIN"], ["features/admin/components/SecurityFirewallPanel.tsx"]),
  todo(F, "POST", "/api/admin/security/unblock", ["ADMIN"], ["features/admin/components/SecurityFirewallPanel.tsx"]),
  todo(F, "POST", "/api/admin/view-as/:userId", ["ADMIN"], [], "NOUVEAU « Voir comme » : jeton readOnly 15 min { sub: cible, impersonatedBy: admin }, journalisé (auditLog) ; session.ts gère déjà readOnly/impersonatedBy et le routeur refuse les écritures."),
  todo(F, "POST", "/api/admin/view-as/stop", "user", [], "NOUVEAU : rend la session admin d'origine."),
];

import { QUOTES_ENDPOINTS } from "./domains/quotes";
import { SHOP_ENDPOINTS } from "./domains/shop";
import { ACADEMY_ENDPOINTS } from "./domains/academy";
import { WORKSPACE_ENDPOINTS } from "./domains/workspace";
import { AMBASSADORS_ENDPOINTS } from "./domains/ambassadors";
import { ADMIN_ENDPOINTS } from "./domains/admin";
import { REVIEWS_ENDPOINTS } from "./domains/reviews";
import { CLASSROOM_ENDPOINTS } from "./domains/classroom";

/** Routes spécifiées par les domaines : chacune remplace l'entrée « todo » de même méthode + chemin. */
const DOMAINS: EndpointSpec[] = [
  ...QUOTES_ENDPOINTS,
  ...SHOP_ENDPOINTS,
  ...ACADEMY_ENDPOINTS,
  ...WORKSPACE_ENDPOINTS,
  ...AMBASSADORS_ENDPOINTS,
  ...ADMIN_ENDPOINTS,
  ...REVIEWS_ENDPOINTS,
  ...CLASSROOM_ENDPOINTS,
];
const specified = new Set(DOMAINS.map((e) => `${e.method} ${e.path}`));

export const ENDPOINTS: EndpointSpec[] = [...FOUNDATION, ...DOMAINS, ...TODO.filter((t) => !specified.has(`${t.method} ${t.path}`))];
