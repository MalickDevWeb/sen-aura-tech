/** Contrat API, administration : spécification des routes. */
import type { AccountDTO, ProfessionalDTO, UserRole } from "../../types";
import type { EndpointError, EndpointSpec } from "../../endpoints";
import { email, pin } from "@/shared/validation";
import type {
  AdminEnrollmentDTO,
  AdminProfileDTO,
  AdminTrainerPayoutDTO,
  AdminUserDTO,
  AuditEntryDTO,
  BlockedIpDTO,
  SecuritySettingsDTO,
  SpaceEntryDTO,
  ViewAsSessionDTO,
  ViewAsStopDTO,
} from "./dtos";
import {
  F,
  academyListQuerySchema,
  adminProfileStatusSchema,
  adminResetPinSchema,
  adminUserCreateSchema,
  adminUserStatusSchema,
  adminUserUpdateSchema,
  auditQuerySchema,
  enrollmentDecisionSchema,
  pathIdSchema,
  providerVerifySchema,
  securitySettingsSchema,
  trainerPayoutProcessSchema,
  unblockIpSchema,
} from "./schemas";

const E401: EndpointError = { status: 401, when: "Pas de session valide" };
const E403: EndpointError = { status: 403, when: "Rôle autre qu'ADMIN (dont jeton « Voir comme »)" };
const E400V: EndpointError = {
  status: 400,
  when: "Corps invalide → { error, fieldErrors } (mêmes règles que le formulaire)",
};
const E404: EndpointError = { status: 404, when: "Cible introuvable" };
export const ADMIN: UserRole[] = ["ADMIN"];

export const ADMIN_ENDPOINTS: EndpointSpec[] = [
  {
    id: "admin.users.list",
    method: "GET",
    path: "/api/db/users",
    auth: ADMIN,
    request: "?role=<UserRole>&q=<texte ≤ 60> (facultatifs)",
    response: "{ users: AdminUserDTO[] } — du plus récent au plus ancien, sans empreinte de PIN",
    errors: [E401, E403],
    status: "done",
    owner: F,
  },
  {
    id: "admin.users.create",
    method: "POST",
    path: "/api/admin/users",
    auth: ADMIN,
    request:
      "adminUserCreateSchema { fullName: lettres/espaces/'/- 2–80, phone: n° sénégalais 9 chiffres (70/71/75/76/77/78/33), " +
      "email?: e-mail ≤ 160, role: CLIENT|PROFESSIONAL|FORMATEUR|VENDEUR|AMBASSADOR|ADMIN, region?: texte 2–60 sans HTML/SQL }",
    response:
      "201 { user: AdminUserDTO, initialPin: string } — PIN initial (4 chiffres non triviaux) généré par le serveur, affiché une seule fois",
    errors: [E400V, E401, E403, { status: 409, when: "Téléphone ou e-mail déjà utilisé" }],
    notes:
      "Un rôle pro créé par l'admin est validé d'office (proApproved, profil ACTIVE « Attribué par l'administration »).",
    status: "done",
    owner: F,
  },
  {
    id: "admin.users.update",
    method: "PUT",
    path: "/api/admin/users/:id",
    auth: ADMIN,
    request:
      "adminUserUpdateSchema { role?, fullName?, email?, region? } (au moins un champ ; mêmes formats qu'à la création)",
    response: "{ user: AdminUserDTO }",
    errors: [
      E400V,
      E401,
      E403,
      { status: 403, when: "Changement de rôle de son propre compte, ou retrait du dernier admin" },
      E404,
      { status: 409, when: "E-mail déjà utilisé" },
    ],
    notes:
      "Passage à un rôle pro (PROFESSIONAL/VENDEUR/FORMATEUR) : compte validé (proApproved, proStatus ACTIF_ABONNE) et profil du rôle " +
      "créé/activé. Passage à CLIENT : statut pro effacé (les profils restent). Journalisé USER_ROLE_CHANGED / USER_UPDATED_BY_ADMIN.",
    status: "done",
    owner: F,
  },
  {
    id: "admin.users.delete",
    method: "DELETE",
    path: "/api/admin/users/:id",
    auth: ADMIN,
    response: "{}",
    errors: [E401, E403, { status: 403, when: "Son propre compte, ou dernier admin" }, E404],
    notes:
      "Supprime le compte et ses profils métier ; les commandes/devis historiques sont conservés (nom figé). Journalisé.",
    status: "done",
    owner: F,
  },
  {
    id: "admin.users.status",
    method: "PUT",
    path: "/api/admin/users/:phone/status",
    auth: ADMIN,
    request: ":phone = 9 chiffres ; adminUserStatusSchema { status: ACTIVE|PENDING|SUSPENDED }",
    response: "{ user: AdminUserDTO }",
    errors: [E400V, E401, E403, { status: 403, when: "Son propre compte" }, E404],
    notes:
      "ACTIVE : réactive le compte et, pour un rôle pro, le valide (proApproved, ACTIF_ABONNE, profil + abonnement ACTIVE). " +
      "PENDING : remet un compte pro en attente. SUSPENDED : plus aucune connexion ni session valide.",
    status: "done",
    owner: F,
  },
  {
    id: "admin.users.resetPin",
    method: "POST",
    path: "/api/admin/users/reset-pin",
    auth: ADMIN,
    request: "adminResetPinSchema { phone: n° sénégalais, newPin?: 4 chiffres non triviaux (sinon généré) }",
    response: "{ account: AccountDTO, newPin: string }",
    errors: [E400V, E401, E403, { status: 404, when: "Aucun compte pour ce numéro" }],
    notes: "Débloque aussi le compte (compteur d'échecs remis à zéro). Journalisé PIN_RESET_BY_ADMIN sans le PIN.",
    status: "done",
    owner: F,
  },
  {
    id: "admin.profiles.list",
    method: "GET",
    path: "/api/admin/profiles",
    auth: ADMIN,
    response: "{ profiles: AdminProfileDTO[] } — en attente d'abord, puis du plus récent au plus ancien",
    errors: [E401, E403],
    status: "done",
    owner: F,
  },
  {
    id: "admin.profiles.status",
    method: "PUT",
    path: "/api/admin/profiles/:id/status",
    auth: ADMIN,
    request: "adminProfileStatusSchema { status: ACTIVE|PENDING|SUSPENDED }",
    response: "{ profile: AdminProfileDTO, user: AdminUserDTO }",
    errors: [E400V, E401, E403, E404],
    notes:
      "ACTIVE : profil ACTIVE + dernier abonnement PENDING_PAYMENT/SUSPENDED → ACTIVE (échéance +30 j) ; si c'est le rôle principal " +
      "du compte : proApproved=true, proStatus=ACTIF_ABONNE (l'espace est utilisable dès la connexion suivante) ; un prestataire " +
      "activé reçoit une fiche marketplace (non certifiée) s'il n'en a pas. SUSPENDED : abonnement SUSPENDED, rôle principal → SUSPENDU. " +
      "PENDING : retour en attente (PENDING_PAYMENT, EN_ATTENTE).",
    status: "done",
    owner: F,
  },
  {
    id: "admin.profiles.delete",
    method: "DELETE",
    path: "/api/admin/profiles/:id",
    auth: ADMIN,
    response: "{}",
    errors: [E401, E403, E404],
    notes: "Supprime le profil et ses abonnements ; le compte est conservé.",
    status: "done",
    owner: F,
  },
  {
    id: "admin.security.settings",
    method: "GET",
    path: "/api/admin/security/settings",
    auth: ADMIN,
    response: "{ settings: SecuritySettingsDTO }",
    errors: [E401, E403],
    status: "done",
    owner: F,
  },
  {
    id: "admin.security.saveSettings",
    method: "POST",
    path: "/api/admin/security/settings",
    auth: ADMIN,
    request: "securitySettingsSchema { maxAttempts: entier 1–20, lockDurationMinutes: entier 1–1440 }",
    response: "{ settings: SecuritySettingsDTO }",
    errors: [E400V, E401, E403],
    notes:
      "À appliquer par le backend au verrouillage après échecs de PIN (le faux serveur d'authentification garde 5 essais / 15 min).",
    status: "done",
    owner: F,
  },
  {
    id: "admin.security.blockedIps",
    method: "GET",
    path: "/api/admin/security/blocked-ips",
    auth: ADMIN,
    response: "{ blockedIps: BlockedIpDTO[] } — entrées expirées exclues",
    errors: [E401, E403],
    status: "done",
    owner: F,
  },
  {
    id: "admin.security.unblock",
    method: "POST",
    path: "/api/admin/security/unblock",
    auth: ADMIN,
    request: "unblockIpSchema { ip: IPv4 ou IPv6 }",
    response: "{}",
    errors: [E400V, E401, E403, { status: 404, when: "Adresse absente de la liste" }],
    status: "done",
    owner: F,
  },
  {
    id: "admin.providers.verify",
    method: "PUT",
    path: "/api/admin/providers/:id/verify",
    auth: ADMIN,
    request: "providerVerifySchema { verified: boolean }",
    response: "{ provider: ProfessionalDTO }",
    errors: [E400V, E401, E403, E404],
    notes: "Certification d'un prestataire de la marketplace (badge « Certifié »). Journalisé.",
    status: "done",
    owner: F,
  },
  {
    id: "admin.academy.enrollments",
    method: "GET",
    path: "/api/admin/academy/enrollments",
    auth: ADMIN,
    request: "?status=EN_ATTENTE|PAYE|GRATUIT|ALL (EN_ATTENTE par défaut) — academyListQuerySchema",
    response: "{ enrollments: AdminEnrollmentDTO[] } — avec formation, formateur, montant (prix de la formation)",
    errors: [E400V, E401, E403],
    status: "done",
    owner: F,
  },
  {
    id: "admin.academy.enrollmentDecision",
    method: "POST",
    path: "/api/admin/academy/enrollments/:id/decision",
    auth: ADMIN,
    request: "enrollmentDecisionSchema { decision: VALIDER|REFUSER }",
    response: "{ enrollment: AdminEnrollmentDTO | null } (null si refusée : l'inscription est supprimée)",
    errors: [E400V, E401, E403, E404, { status: 409, when: "Inscription déjà payée ou gratuite" }],
    notes:
      "Seul moyen de passer une inscription payante EN_ATTENTE → PAYE (paiement Wave / Orange Money constaté). Les honoraires du " +
      "formateur ne comptent que les inscriptions PAYE. Journalisé ENROLLMENT_PAID / ENROLLMENT_REFUSED.",
    status: "done",
    owner: F,
  },
  {
    id: "admin.academy.payouts",
    method: "GET",
    path: "/api/admin/academy/payouts",
    auth: ADMIN,
    request: "?status=EN_ATTENTE|PAYE|REJETE|ALL (EN_ATTENTE par défaut) — academyListQuerySchema",
    response: "{ payouts: AdminTrainerPayoutDTO[] } — demandes de retrait des formateurs (collection trainerPayouts)",
    errors: [E400V, E401, E403],
    status: "done",
    owner: F,
  },
  {
    id: "admin.academy.payoutProcess",
    method: "POST",
    path: "/api/admin/academy/payouts/:id/process",
    auth: ADMIN,
    request: "trainerPayoutProcessSchema { decision: PAYE|REJETE, note?: texte ≤ 200 sans HTML/SQL }",
    response: "{ payout: AdminTrainerPayoutDTO }",
    errors: [E400V, E401, E403, E404, { status: 409, when: "Demande déjà traitée" }],
    notes:
      "EN_ATTENTE → PAYE (virement effectué) ou REJETE (le montant redevient disponible au formateur). Journalisé TRAINER_PAYOUT_PAID / _REJECTED.",
    status: "done",
    owner: F,
  },
  {
    id: "admin.audit",
    method: "GET",
    path: "/api/admin/audit-log",
    auth: ADMIN,
    request: "auditQuerySchema ?limit=1–500 (100 par défaut)&action=CODE_ACTION",
    response: "{ entries: AuditEntryDTO[] } — du plus récent au plus ancien",
    errors: [E400V, E401, E403],
    status: "done",
    owner: F,
  },
  {
    id: "admin.spaces",
    method: "GET",
    path: "/api/admin/spaces",
    auth: ADMIN,
    response:
      "{ spaces: SpaceEntryDTO[] } — Client, Prestataire Pro, Vendeur, Formateur, Ambassadeur, Partenaire ; pour chacun les comptes " +
      "qui l'ouvrent (comptes TEST d'abord, puis comptes réels ; jamais un admin)",
    errors: [E401, E403],
    notes: "Alimente « Parcourir les espaces » : chaque entrée s'ouvre via POST /api/admin/view-as/:userId.",
    status: "done",
    owner: F,
  },
  {
    id: "admin.viewAs.start",
    method: "POST",
    path: "/api/admin/view-as/:userId",
    auth: ADMIN,
    request: ":userId = id du compte à consulter (pathIdSchema)",
    response:
      "ViewAsSessionDTO { token (lecture seule, 15 min), account, activeProfile, readOnly: true, impersonatedBy, expiresAt }",
    errors: [
      { status: 400, when: "Son propre compte" },
      E401,
      E403,
      { status: 403, when: "Compte cible administrateur" },
      E404,
      { status: 409, when: "Compte cible suspendu" },
    ],
    notes:
      "Ne touche PAS au cookie de session de l'admin. Journalisé VIEW_AS_START (cible, rôle). Le jeton ne donne accès qu'aux lectures " +
      "de l'espace de la cible ; toute écriture → 403 « Mode consultation ».",
    status: "done",
    owner: F,
  },
  {
    id: "admin.viewAs.stop",
    method: "POST",
    path: "/api/admin/view-as/stop",
    auth: "user",
    request: "Jeton « Voir comme » en Authorization: Bearer",
    response: "ViewAsStopDTO { account (admin), token (admin, neuf) }",
    errors: [
      { status: 400, when: "Le jeton n'est pas un jeton « Voir comme »" },
      E401,
      { status: 403, when: "L'admin d'origine n'est plus admin ou est suspendu" },
    ],
    notes:
      "Autorisé en lecture seule. Journalisé VIEW_AS_STOP. Si le jeton a expiré (401), le navigateur restaure la session admin via le cookie.",
    status: "done",
    owner: F,
  },
];
