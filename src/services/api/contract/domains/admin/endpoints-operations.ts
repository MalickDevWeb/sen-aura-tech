/** Contrat API, administration : routes de sécurité, academy, journal d'audit et « Voir comme ». */
import type { EndpointSpec } from "../../endpoints";
import { F } from "./schemas";
import { ADMIN, E400V, E401, E403, E404 } from "./endpoint-errors";

export const ADMIN_OPERATIONS_ENDPOINTS: EndpointSpec[] = [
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
    request:
      "trainerPayoutProcessSchema { decision: PAYE|REJETE, transactionRef (obligatoire si PAYE : 4–60, unique), note? (≤ 200 ; ≥ 5 si REJETE) }",
    response: "{ payout: AdminTrainerPayoutDTO }",
    errors: [
      E400V,
      E401,
      E403,
      E404,
      { status: 409, when: "Demande déjà traitée (par cette route ou par paiements), ou référence déjà utilisée" },
      { status: 409, when: "Demande pas encore arrivée dans la file des paiements (DemandeNonTransmise)" },
    ],
    notes:
      "Façade de TraiterReversement (paiements) : une seule décision possible par demande, quelle que soit la route. EN_ATTENTE → PAYE (versement effectué) ou REJETE (le montant redevient disponible au formateur). Journalisé PAYOUT_PAID / PAYOUT_REJECTED.",
    status: "done",
    owner: F,
  },
  {
    id: "admin.audit",
    method: "GET",
    path: "/api/admin/audit-log",
    auth: ADMIN,
    request:
      "auditQuerySchema ?limit=1–500 (100 par défaut)&action=CODE_ACTION&actorId=<compte> (activité d'une personne)",
    response:
      "{ entries: AuditEntryDTO[] } — du plus récent au plus ancien ; `teamRole` = rôle d'équipe au titre duquel un membre a agi",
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
      "ViewAsSessionDTO { account, activeProfile, readOnly: true, impersonatedBy, expiresAt } + cookie httpOnly sat_consultation (lecture seule, 15 min)",
    errors: [
      { status: 400, when: "Son propre compte" },
      E401,
      E403,
      { status: 403, when: "Compte cible administrateur" },
      E404,
      { status: 409, when: "Compte cible suspendu" },
    ],
    notes:
      "Ne touche PAS au cookie sat_session de l'admin ; aucun jeton dans la réponse. Journalisé VIEW_AS_START (cible, rôle). " +
      "Tant qu'il est valable, sat_consultation est prioritaire : il ne donne accès qu'aux lectures de l'espace de la cible ; " +
      "toute écriture → 403 « Mode consultation ». Le navigateur relit ensuite l'état par GET /api/auth/session.",
    status: "done",
    owner: F,
  },
  {
    id: "admin.viewAs.stop",
    method: "POST",
    path: "/api/admin/view-as/stop",
    auth: "user",
    request: "Cookie httpOnly sat_consultation (envoyé par le navigateur)",
    response: "ViewAsStopDTO { account (admin) } + cookie sat_consultation effacé (sat_session inchangé)",
    errors: [
      { status: 400, when: "Aucune consultation « Voir comme » en cours (« Aucune consultation en cours. »)" },
      E401,
      { status: 403, when: "L'admin d'origine n'est plus admin ou est suspendu" },
    ],
    notes:
      "Autorisé en lecture seule. Journalisé VIEW_AS_STOP. Le navigateur relit ensuite l'état par GET /api/auth/session " +
      "(session admin) ; si la consultation avait déjà expiré, il fait de même.",
    status: "done",
    owner: F,
  },
];
