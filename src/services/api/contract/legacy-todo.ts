/** Routes historiques appelées par le frontend avant leur spécification (status « todo »).
 * Chacune est remplacée automatiquement par la route spécifiée dans contract/domains/* (même méthode + chemin). */
import type { EndpointAuth, EndpointOwner, EndpointSpec } from "./endpoints";

/* ================================================================== */
/* À FAIRE par les agents de domaine (appelés aujourd'hui par le front) */
/* ================================================================== */

const todo = (
  owner: EndpointOwner,
  method: EndpointSpec["method"],
  path: string,
  auth: EndpointAuth,
  usedBy: string[],
  notes?: string,
): EndpointSpec => ({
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

export const TODO: EndpointSpec[] = [
  // a. Devis, contact, communauté, partenaires, documents, IA, notifications
  todo(A, "POST", "/api/quotes/submit", "user", ["features/quotes/components/QuoteModal.tsx", "shared/state/store.ts"]),
  todo(
    A,
    "GET",
    "/api/quotes",
    "user",
    ["features/client/hooks/useClientRemoteSync.ts"],
    "Client : ses devis ; admin : tous.",
  ),
  todo(A, "GET", "/api/db/quotes", ["ADMIN"], ["shared/state/store.ts"]),
  todo(A, "PUT", "/api/quotes/:id/proposal", ["ADMIN"], ["shared/state/store.ts"]),
  todo(
    A,
    "PUT",
    "/api/quotes/:id/decision",
    "user",
    ["features/client/components/tabs/ClientQuotesTab.tsx"],
    "Propriétaire du devis uniquement.",
  ),
  todo(A, "DELETE", "/api/quotes/:id", "user", ["shared/state/store.ts"]),
  todo(A, "POST", "/api/community/cv-submission", "public", ["features/community/components/CvSubmissionModal.tsx"]),
  todo(
    A,
    "POST",
    "/api/partners/apply",
    "public",
    ["features/partners/components/RegisterPartnerModal.tsx"],
    "Pas de rôle PARTENAIRE dans UserRole : à trancher (compte TEST Partenaire = CLIENT + fiche partenaire).",
  ),
  todo(A, "POST", "/api/invoices/generate", "user", ["features/documents/components/OfficialInvoiceModal.tsx"]),
  todo(A, "POST", "/api/documents/archive", "user", ["services/documents/pdfGenerator.ts"]),
  todo(
    A,
    "POST",
    "/api/email/send",
    ["ADMIN"],
    ["features/documents/components/OfficialInvoiceModal.tsx", "features/auth/services/securityPinService.ts"],
  ),
  todo(A, "POST", "/api/whatsapp/send-template", ["ADMIN"], ["features/auth/services/securityPinService.ts"]),
  todo(A, "POST", "/api/notifications/pro-receipt", "public", ["features/auth/services/securityPinService.ts"]),
  todo(
    A,
    "POST",
    "/api/ai/chat",
    "public",
    ["features/ai-assistant/components/AIAssistantDrawer.tsx"],
    "Mode démo : réponses simulées clairement marquées « mode démo ».",
  ),
  todo(A, "GET", "/api/tickets", "user", [
    "features/client/hooks/useClientRemoteSync.ts",
    "features/admin/hooks/useAdminData.ts",
  ]),
  todo(A, "POST", "/api/tickets", "user", ["features/client/components/tabs/ClientMessagesTab.tsx"]),

  // b. Boutique, marketplace multi-vendeurs, panier, espace vendeur, réservations
  todo(
    B,
    "POST",
    "/api/checkout/process",
    "user",
    ["features/shop/components/CartDrawer.tsx"],
    "Paiement Wave/OM simulé : EN_ATTENTE → PAYÉ par action admin, jamais de faux « payé ».",
  ),
  todo(B, "POST", "/api/db/orders", "user", ["shared/state/store.ts"]),
  todo(B, "GET", "/api/db/orders", ["ADMIN"], ["shared/state/store.ts", "features/account/hooks/useDashboardData.ts"]),
  todo(
    B,
    "GET",
    "/api/vendor/products",
    ["VENDEUR"],
    ["features/seller/hooks/useVendorSpace.ts", "features/account/hooks/useDashboardData.ts"],
    "Uniquement les produits du vendeur connecté.",
  ),
  todo(B, "POST", "/api/vendor/products", ["VENDEUR"], ["features/seller/components/VendorProductUploadForm.tsx"]),
  todo(
    B,
    "PUT",
    "/api/vendor/products/:id",
    ["VENDEUR"],
    ["features/seller/components/VendorProductUploadForm.tsx", "features/seller/hooks/useVendorSpace.ts"],
    "403 si le produit appartient à un autre vendeur.",
  ),
  todo(B, "DELETE", "/api/vendor/products/:id", ["VENDEUR"], ["features/seller/hooks/useVendorSpace.ts"]),
  todo(
    B,
    "GET",
    "/api/vendor/orders",
    ["VENDEUR"],
    ["features/seller/hooks/useVendorSpace.ts", "features/account/hooks/useDashboardData.ts"],
    "Commandes contenant au moins un produit du vendeur (lignes des autres vendeurs masquées).",
  ),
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
  todo(
    C,
    "POST",
    "/api/trainer/courses",
    ["FORMATEUR"],
    ["features/trainer/components/FormateurCourseUploadForm.tsx"],
    "Le formateur ne gère que SES formations (GET /api/trainer/courses à ajouter côté front si besoin).",
  ),
  todo(
    C,
    "PUT",
    "/api/trainer/courses/:id",
    ["FORMATEUR"],
    ["features/trainer/components/FormateurCourseUploadForm.tsx"],
  ),
  todo(C, "DELETE", "/api/trainer/courses/:id", ["FORMATEUR"], ["features/trainer/components/FormateurDashboard.tsx"]),
  todo(C, "POST", "/api/courses", ["ADMIN"], ["features/admin/components/tabs/AdminAcademyTab.tsx"]),
  todo(C, "PUT", "/api/courses/:id", ["ADMIN"], ["features/admin/components/tabs/AdminAcademyTab.tsx"]),
  todo(C, "DELETE", "/api/courses/:id", ["ADMIN"], ["features/admin/components/tabs/AdminAcademyTab.tsx"]),

  // d. Espace client, espace prestataire
  todo(
    D,
    "GET",
    "/api/client/orders",
    "user",
    ["features/client/hooks/useClientRemoteSync.ts"],
    "Commandes de l'utilisateur connecté uniquement.",
  ),
  todo(D, "GET", "/api/pro/profile", "user", [
    "features/provider/components/ProProfileEditor.tsx",
    "features/provider/hooks/useProDashboard.ts",
  ]),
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
  todo(
    D,
    "GET",
    "/api/pro/portfolio",
    ["PROFESSIONAL"],
    ["features/provider/components/ProPortfolioManager.tsx"],
    "Paramètre ?proId= pour la vue publique / admin.",
  ),
  todo(D, "POST", "/api/pro/portfolio", ["PROFESSIONAL"], ["features/provider/components/ProPortfolioUploadForm.tsx"]),
  todo(
    D,
    "PUT",
    "/api/pro/portfolio/:id",
    ["PROFESSIONAL"],
    ["features/provider/components/ProPortfolioUploadForm.tsx", "features/provider/components/ProPortfolioManager.tsx"],
  ),
  todo(
    D,
    "DELETE",
    "/api/pro/portfolio/:id",
    ["PROFESSIONAL"],
    ["features/provider/components/ProPortfolioManager.tsx"],
  ),

  // e. Ambassadeurs
  todo(AMB, "POST", "/api/ambassadors/apply", "public", [
    "features/ambassadors/application/hooks/useAmbassadorApplication.ts",
  ]),
  todo(AMB, "GET", "/api/ambassadors/me", "user", ["features/ambassadors/portal/hooks/useAmbassador.ts"]),
  todo(
    AMB,
    "GET",
    "/api/ambassadors/prospects/:ambassadorCode",
    "user",
    ["features/ambassadors/portal/api/ambassador.api.ts"],
    "Ambassadeur : ses prospects uniquement.",
  ),
  todo(AMB, "POST", "/api/ambassadors/prospects", "user", [
    "features/ambassadors/portal/api/ambassador.api.ts",
    "features/ambassadors/admin/api/ambassador-admin.api.ts",
  ]),
  todo(AMB, "GET", "/api/ambassadors/commissions/:ambassadorCode", "user", [
    "features/ambassadors/portal/api/ambassador.api.ts",
  ]),
  todo(AMB, "GET", "/api/ambassadors/leaderboard", "user", ["features/ambassadors/portal/api/ambassador.api.ts"]),
  todo(AMB, "POST", "/api/ambassadors/payouts/request", "user", ["features/ambassadors/portal/api/ambassador.api.ts"]),
  todo(
    AMB,
    "GET",
    "/api/ambassadors/applications",
    ["ADMIN"],
    ["features/ambassadors/admin/api/ambassador-admin.api.ts"],
  ),
  todo(
    AMB,
    "POST",
    "/api/ambassadors/applications/:id/status",
    ["ADMIN"],
    ["features/ambassadors/admin/api/ambassador-admin.api.ts"],
  ),
  todo(AMB, "GET", "/api/ambassadors/prospects", ["ADMIN"], ["features/ambassadors/admin/api/ambassador-admin.api.ts"]),
  todo(
    AMB,
    "PUT",
    "/api/ambassadors/prospects/:id/status",
    ["ADMIN"],
    ["features/ambassadors/admin/api/ambassador-admin.api.ts"],
  ),
  todo(
    AMB,
    "GET",
    "/api/ambassadors/commissions",
    ["ADMIN"],
    ["features/ambassadors/admin/api/ambassador-admin.api.ts"],
  ),
  todo(AMB, "GET", "/api/ambassadors/payouts", ["ADMIN"], ["features/ambassadors/admin/api/ambassador-admin.api.ts"]),
  todo(
    AMB,
    "POST",
    "/api/ambassadors/payouts/:id/process",
    ["ADMIN"],
    ["features/ambassadors/admin/api/ambassador-admin.api.ts"],
  ),
  todo(AMB, "GET", "/api/ambassadors/stats", ["ADMIN"], ["features/ambassadors/admin/api/ambassador-admin.api.ts"]),

  // f. Admin
  todo(F, "GET", "/api/db/users", ["ADMIN"], ["features/account/hooks/useDashboardData.ts"]),
  todo(F, "PUT", "/api/admin/users/:id", ["ADMIN"], ["features/admin/components/tabs/AdminUsersTab.tsx"]),
  todo(F, "DELETE", "/api/admin/users/:id", ["ADMIN"], ["features/admin/components/tabs/AdminUsersTab.tsx"]),
  todo(F, "PUT", "/api/admin/users/:phone/status", ["ADMIN"], ["features/auth/services/securityPinService.ts"]),
  todo(F, "POST", "/api/admin/users/reset-pin", ["ADMIN"], ["features/auth/services/securityPinService.ts"]),
  todo(F, "GET", "/api/admin/profiles", ["ADMIN"], ["features/admin/hooks/useAdminData.ts"]),
  todo(
    F,
    "PUT",
    "/api/admin/profiles/:id/status",
    ["ADMIN"],
    ["features/admin/hooks/useAdminData.ts"],
    "Validation d'un profil pro : passe l'abonnement PENDING_PAYMENT → ACTIVE.",
  ),
  todo(F, "DELETE", "/api/admin/profiles/:id", ["ADMIN"], ["features/admin/hooks/useAdminData.ts"]),
  todo(F, "GET", "/api/admin/security/blocked-ips", ["ADMIN"], ["features/admin/components/SecurityFirewallPanel.tsx"]),
  todo(F, "GET", "/api/admin/security/settings", ["ADMIN"], ["features/admin/components/SecurityFirewallPanel.tsx"]),
  todo(F, "POST", "/api/admin/security/settings", ["ADMIN"], ["features/admin/components/SecurityFirewallPanel.tsx"]),
  todo(F, "POST", "/api/admin/security/unblock", ["ADMIN"], ["features/admin/components/SecurityFirewallPanel.tsx"]),
  todo(
    F,
    "POST",
    "/api/admin/view-as/:userId",
    ["ADMIN"],
    [],
    "NOUVEAU « Voir comme » : jeton readOnly 15 min { sub: cible, impersonatedBy: admin }, journalisé (auditLog) ; session.ts gère déjà readOnly/impersonatedBy et le routeur refuse les écritures.",
  ),
  todo(F, "POST", "/api/admin/view-as/stop", "user", [], "NOUVEAU : rend la session admin d'origine."),
];
