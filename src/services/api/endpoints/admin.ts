/**
 * Administration : comptes, profils métier, sécurité, commandes, prestataires, journal d'audit,
 * « Parcourir les espaces » et « Voir comme ». Contrat : contract/domains/admin.ts.
 * Les fonctions renvoient un `ApiResult` : `ok` seulement si le serveur (réel ou simulé) a confirmé.
 */
import type { AccountDTO, ProfessionalDTO } from "../contract/types";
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
} from "../contract/domains/admin";
import { request } from "../transport";
import type { ApiResult } from "../transport/types";

/** Champs invalides renvoyés par le serveur (400). */
export type FieldErrorsBody = { fieldErrors?: Record<string, string> };

const id = (value: string) => encodeURIComponent(value);

export const adminApi = {
  /* ---------- Comptes ---------- */
  listUsers(params: { role?: string; q?: string } = {}) {
    return request<{ users: AdminUserDTO[] }>("GET", "/api/db/users", { query: params });
  },
  createUser(body: { fullName: string; phone: string; email?: string; role: string; region?: string }) {
    return request<{ user: AdminUserDTO; initialPin: string } & FieldErrorsBody>("POST", "/api/admin/users", { body });
  },
  updateUser(userId: string, body: { role?: string; fullName?: string; email?: string; region?: string }) {
    return request<{ user: AdminUserDTO } & FieldErrorsBody>("PUT", `/api/admin/users/${id(userId)}`, { body });
  },
  deleteUser(userId: string) {
    return request<{}>("DELETE", `/api/admin/users/${id(userId)}`);
  },
  /** `phone` : 9 chiffres. ACTIVE = valider / réactiver, PENDING = remettre en attente, SUSPENDED = bloquer. */
  setUserStatus(phone: string, status: "ACTIVE" | "PENDING" | "SUSPENDED") {
    const digits = String(phone)
      .replace(/\D/g, "")
      .replace(/^221(?=\d{9}$)/, "");
    return request<{ user: AdminUserDTO } & FieldErrorsBody>("PUT", `/api/admin/users/${id(digits)}/status`, {
      body: { status },
    });
  },
  /** Nouveau PIN (généré par le serveur si `newPin` est absent). */
  resetPin(body: { phone: string; newPin?: string }) {
    return request<{ account: AccountDTO; newPin: string } & FieldErrorsBody>("POST", "/api/admin/users/reset-pin", {
      body,
    });
  },

  /* ---------- Profils métier ---------- */
  listProfiles() {
    return request<{ profiles: AdminProfileDTO[] }>("GET", "/api/admin/profiles");
  },
  setProfileStatus(profileId: string, status: "ACTIVE" | "PENDING" | "SUSPENDED") {
    return request<{ profile: AdminProfileDTO; user: AdminUserDTO }>(
      "PUT",
      `/api/admin/profiles/${id(profileId)}/status`,
      { body: { status } },
    );
  },
  deleteProfile(profileId: string) {
    return request<{}>("DELETE", `/api/admin/profiles/${id(profileId)}`);
  },

  /* ---------- Sécurité ---------- */
  getSecuritySettings() {
    return request<{ settings: SecuritySettingsDTO }>("GET", "/api/admin/security/settings");
  },
  saveSecuritySettings(body: SecuritySettingsDTO) {
    return request<{ settings: SecuritySettingsDTO } & FieldErrorsBody>("POST", "/api/admin/security/settings", {
      body,
    });
  },
  listBlockedIps() {
    return request<{ blockedIps: BlockedIpDTO[] }>("GET", "/api/admin/security/blocked-ips");
  },
  unblockIp(ip: string) {
    return request<{}>("POST", "/api/admin/security/unblock", { body: { ip } });
  },

  /* ---------- Prestataires, audit ---------- */
  verifyProvider(providerId: string, verified: boolean) {
    return request<{ provider: ProfessionalDTO }>("PUT", `/api/admin/providers/${id(providerId)}/verify`, {
      body: { verified },
    });
  },
  auditLog(params: { limit?: number; action?: string } = {}) {
    return request<{ entries: AuditEntryDTO[] }>("GET", "/api/admin/audit-log", { query: params });
  },

  /* ---------- Academy : encaissements, retraits formateurs ---------- */
  listAcademyEnrollments(status: "EN_ATTENTE" | "PAYE" | "GRATUIT" | "ALL" = "EN_ATTENTE") {
    return request<{ enrollments: AdminEnrollmentDTO[] }>("GET", "/api/admin/academy/enrollments", {
      query: { status },
    });
  },
  decideEnrollment(enrollmentId: string, decision: "VALIDER" | "REFUSER") {
    return request<{ enrollment: AdminEnrollmentDTO | null }>(
      "POST",
      `/api/admin/academy/enrollments/${id(enrollmentId)}/decision`,
      { body: { decision } },
    );
  },
  listTrainerPayouts(status: "EN_ATTENTE" | "PAYE" | "REJETE" | "ALL" = "EN_ATTENTE") {
    return request<{ payouts: AdminTrainerPayoutDTO[] }>("GET", "/api/admin/academy/payouts", { query: { status } });
  },
  processTrainerPayout(payoutId: string, body: { decision: "PAYE" | "REJETE"; note?: string }) {
    return request<{ payout: AdminTrainerPayoutDTO } & FieldErrorsBody>(
      "POST",
      `/api/admin/academy/payouts/${id(payoutId)}/process`,
      { body },
    );
  },

  /* ---------- Parcourir les espaces / Voir comme ---------- */
  listSpaces() {
    return request<{ spaces: SpaceEntryDTO[] }>("GET", "/api/admin/spaces");
  },
  /**
   * Ouvre une consultation en lecture seule. Ne modifie PAS le jeton courant : c'est le `store`
   * qui met le jeton admin de côté et installe celui-ci.
   */
  startViewAs(userId: string): Promise<ApiResult<ViewAsSessionDTO>> {
    return request<ViewAsSessionDTO>("POST", `/api/admin/view-as/${id(userId)}`);
  },
  /** À appeler AVEC le jeton de consultation : journalise la fin et rend un jeton admin. */
  stopViewAs(): Promise<ApiResult<ViewAsStopDTO>> {
    return request<ViewAsStopDTO>("POST", "/api/admin/view-as/stop");
  },
};

/** Erreurs par champ d'une réponse 400/409 (pour `setServerErrors`). */
export function fieldErrorsOf(res: ApiResult<unknown>): Record<string, string> | null {
  const data = res.data as FieldErrorsBody | null;
  return !res.ok && data?.fieldErrors && typeof data.fieldErrors === "object" ? data.fieldErrors : null;
}
