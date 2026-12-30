/**
 * Mappeurs de l'administration : comptes, profils métier, pare-feu, journal d'audit, encaissements Academy,
 * « Parcourir les espaces » et « Voir comme ». Contrat : contract/domains/admin.ts.
 * Formes de base réutilisées : compte et profil métier (./account), prestataire (./shop).
 */
import type { UserRole } from "../contract/types";
import type {
  AdminAccountStatus,
  AdminTrashEntityType,
  AdminTrashItemDTO,
  AdminEnrollmentDTO,
  AdminProfileDTO,
  AdminTrainerPayoutDTO,
  AdminUserDTO,
  AuditEntryDTO,
  BlockedIpDTO,
  SecuritySettingsDTO,
  SpaceCandidateDTO,
  SpaceEntryDTO,
  SpaceType,
  ViewAsSessionDTO,
  ViewAsStopDTO,
} from "../contract/domains/admin";
import { f, isRecord, mapper, type Field } from "./core";
import { PROFILE_ROW_STATUSES, PROFILE_ROW_TYPES, toAccount, toProfileRow, USER_ROLES } from "./account";

/* ---------------- Valeurs fermées (une valeur inconnue devient l'état neutre) ---------------- */

/** Statut de connexion du compte : ACTIVE est l'état par défaut d'un compte (la validation pro, elle, est `proApproved`). */
const ACCOUNT_STATUSES: readonly AdminAccountStatus[] = ["ACTIVE", "SUSPENDED"];
const TRASH_ENTITY_TYPES: readonly AdminTrashEntityType[] = [
  "USER",
  "PARTNER",
  "PROSPECT",
  "AMBASSADOR",
  "PRODUCT",
  "COURSE",
  "QUOTE",
];
/** Une IP de statut illisible reste une simple alerte (jamais affichée « bloquée » sans le serveur). */
const BLOCKED_IP_STATUSES: readonly BlockedIpDTO["status"][] = ["BLOCKED", "WARNING"];
/** Jamais de faux « payé » : un encaissement illisible reste EN_ATTENTE. */
const ENROLLMENT_PAYMENT_STATUSES: readonly AdminEnrollmentDTO["paymentStatus"][] = ["EN_ATTENTE", "PAYE", "GRATUIT"];
const PAYOUT_STATUSES: readonly AdminTrainerPayoutDTO["status"][] = ["EN_ATTENTE", "PAYE", "REJETE"];
const PAYOUT_METHODS: readonly AdminTrainerPayoutDTO["method"][] = ["WAVE", "ORANGE_MONEY", "VIREMENT"];
const SPACE_TYPES: readonly SpaceType[] = [
  "CLIENT",
  "PROFESSIONAL",
  "VENDEUR",
  "FORMATEUR",
  "AMBASSADOR",
  "PARTENAIRE",
];

/* ---------------- Comptes ---------------- */

/** Profil métier résumé dans une ligne de compte. */
const toUserProfileSummary = mapper<AdminUserDTO["profiles"][number]>({
  type: f.oneOf(PROFILE_ROW_TYPES, "PROFESSIONAL").from("profile_type", "profileType"),
  status: f.oneOf(PROFILE_ROW_STATUSES, "PENDING"),
});

export const toAdminUser = mapper<AdminUserDTO>({
  ...toAccount.spec,
  status: f.oneOf(ACCOUNT_STATUSES, "ACTIVE"),
  isTestAccount: f.optBool(),
  lastLoginAt: f.orNull(f.optDate()),
  lockedUntil: f.orNull(f.optDate()),
  profiles: f.list(toUserProfileSummary),
  partnerCompany: f.nullableStr(),
  anonymizedAt: f.optDate(),
});

export const toAdminTrashItem = mapper<AdminTrashItemDTO>({
  id: f.str(),
  entityType: f.oneOf(TRASH_ENTITY_TYPES, "USER"),
  entityId: f.str(),
  label: f.str(),
  deletedBy: f.str(),
  deletedAt: f.date(),
});

/* ---------------- Profils métier ---------------- */

export const toAdminProfile = mapper<AdminProfileDTO>({
  ...toProfileRow.spec,
  full_name: f.nullableStr(),
  email: f.nullableStr(),
  phone: f.nullableStr(),
});

/* ---------------- Sécurité ---------------- */

export const toSecuritySettings = mapper<SecuritySettingsDTO>({
  maxAttempts: f.num(),
  lockDurationMinutes: f.num(),
  purgeCoursesEnabled: f.bool(),
});

export const toBlockedIp = mapper<BlockedIpDTO>({
  ipAddress: f.str().from("ip"),
  reason: f.str(),
  attempts: f.num(),
  status: f.oneOf(BLOCKED_IP_STATUSES, "WARNING"),
  unlocksAt: f.orNull(f.optDate()),
  createdAt: f.date(),
});

/* ---------------- Journal d'audit ---------------- */

export const toAuditEntry = mapper<AuditEntryDTO>({
  id: f.str(),
  at: f.date().from("createdAt", "created_at", "timestamp"),
  actorId: f.str(),
  actorName: f.nullableStr(),
  action: f.str(), // liste ouverte : code inconnu affiché tel quel (AUDIT_ACTION_LABELS[code] ?? code)
  targetId: f.optStr(),
  targetName: f.nullableStr(),
  details: f.optStr(),
  teamRole: f.optStr().from("team_role", "asRole", "onBehalfOf"),
});

/* ---------------- Academy : encaissements, retraits formateurs ---------------- */

export const toAdminEnrollment = mapper<AdminEnrollmentDTO>({
  id: f.str(),
  courseId: f.str(),
  courseTitle: f.str(),
  trainerId: f.nullableStr(),
  trainerName: f.nullableStr(),
  userId: f.nullableStr(),
  studentName: f.str(),
  phone: f.nullableStr(),
  amountFCFA: f.num(),
  paymentStatus: f.oneOf(ENROLLMENT_PAYMENT_STATUSES, "EN_ATTENTE"),
  progressPercent: f.num(),
  certificateId: f.optStr(),
  certificateRevoked: f.bool(),
  createdAt: f.date(),
});

export const toAdminTrainerPayout = mapper<AdminTrainerPayoutDTO>({
  id: f.str(),
  trainerId: f.str(),
  trainerName: f.nullableStr(),
  amountFCFA: f.num(),
  method: f.knownOrRaw(PAYOUT_METHODS, "WAVE"),
  phone: f.str(),
  status: f.oneOf(PAYOUT_STATUSES, "EN_ATTENTE"),
  requestedAt: f.date(),
  processedAt: f.optDate(),
  note: f.optStr(),
});

/* ---------------- Parcourir les espaces / Voir comme ---------------- */

export const toSpaceCandidate = mapper<SpaceCandidateDTO>({
  userId: f.str(),
  fullName: f.str(),
  phone: f.str(),
  role: f.oneOf(USER_ROLES, "CLIENT"), // rôle illisible → le moins privilégié
  isTestAccount: f.bool(),
  pending: f.optBool(),
  detail: f.nullableStr(),
});

export const toSpaceEntry = mapper<SpaceEntryDTO>({
  type: f.oneOf(SPACE_TYPES, "CLIENT"),
  label: f.str(),
  description: f.str(),
  candidates: f.list(toSpaceCandidate),
});

/** Espace ouvert : `activeProfile` du serveur, sinon le rôle du compte consulté, sinon CLIENT. */
const activeProfileField: Field<UserRole> = {
  read: (raw, key) =>
    f.optOneOf(USER_ROLES).read(raw, key) ??
    f.oneOf(USER_ROLES, "CLIENT").read(isRecord(raw.account) ? raw.account : {}, "role"),
  from: () => activeProfileField,
};

/** « Voir comme » démarré : le cookie `sat_consultation` est posé par le serveur, aucun jeton dans la réponse. */
export const toViewAsSession = mapper<ViewAsSessionDTO>({
  account: f.obj(toAccount),
  activeProfile: activeProfileField,
  readOnly: f.constant(true as const), // une consultation « Voir comme » est toujours en lecture seule
  impersonatedBy: f.str(),
  expiresAt: f.date(),
});

/** « Voir comme » terminé : `sat_consultation` effacé, compte admin rendu. */
export const toViewAsStop = mapper<ViewAsStopDTO>({
  account: f.obj(toAccount),
});
