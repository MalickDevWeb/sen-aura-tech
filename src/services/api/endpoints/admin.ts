/**
 * Administration : comptes, profils métier, sécurité, commandes, prestataires, journal d'audit,
 * « Parcourir les espaces » et « Voir comme ». Contrat : contract/domains/admin.ts.
 * Les fonctions renvoient un `ApiResult` : `ok` seulement si le backend a confirmé.
 * Réponses passées par ../mappers/admin.ts. Les objets renvoyés après une écriture sont optionnels
 * (`f.optObj`) : un écran qui vérifie `res.data?.user` ne voit jamais un objet vide inventé.
 */
import type { AdminTrashItemDTO, SecuritySettingsDTO } from "../contract/domains/admin";
import { request } from "../transport";
import type { ApiResult } from "../transport/types";
import { f, mapped, shape } from "../mappers/core";
import { toAccount } from "../mappers/account";
import { toProfessional } from "../mappers/shop";
import {
  toAdminEnrollment,
  toAdminProfile,
  toAdminTrainerPayout,
  toAdminTrashItem,
  toAdminUser,
  toAuditEntry,
  toBlockedIp,
  toSecuritySettings,
  toSpaceEntry,
  toViewAsSession,
  toViewAsStop,
} from "../mappers/admin";

/** Champs invalides renvoyés par le serveur (400). */
export type FieldErrorsBody = { fieldErrors?: Record<string, string> };

const id = (value: string) => encodeURIComponent(value);

export type { AdminTrashItemDTO } from "../contract/domains/admin";

const empty = shape({});
const oneUser = shape({ user: f.optObj(toAdminUser) });
const settings = shape({ settings: f.optObj(toSecuritySettings) });

export const adminApi = {
  /* ---------- Comptes ---------- */
  listUsers(params: { role?: string; q?: string } = {}) {
    return mapped(request("GET", "/api/db/users", { query: params }), shape({ users: f.list(toAdminUser) }));
  },
  createUser(body: { fullName: string; phone: string; email?: string; role: string; region?: string }) {
    return mapped(
      request("POST", "/api/admin/users", { body }),
      shape({ user: f.optObj(toAdminUser), initialPin: f.str() }),
    );
  },
  updateUser(
    userId: string,
    body: { role?: string; fullName?: string; email?: string; phone?: string; region?: string },
  ) {
    return mapped(request("PUT", `/api/admin/users/${id(userId)}`, { body }), oneUser);
  },
  deleteUser(userId: string, confirmationPin: string) {
    return mapped(request("DELETE", `/api/admin/users/${id(userId)}`, { body: { confirmationPin } }), empty);
  },
  updateConfirmationPin(currentPin: string, newPin: string) {
    return mapped(
      request("POST", "/api/admin/confirmation-pin", { body: { currentPin, newPin } }),
      shape({ message: f.str() }),
    );
  },
  /** `phone` : 9 chiffres. ACTIVE = valider / réactiver, PENDING = remettre en attente, SUSPENDED = bloquer. */
  setUserStatus(phone: string, status: "ACTIVE" | "PENDING" | "SUSPENDED") {
    const digits = String(phone)
      .replace(/\D/g, "")
      .replace(/^221(?=\d{9}$)/, "");
    return mapped(request("PUT", `/api/admin/users/${id(digits)}/status`, { body: { status } }), oneUser);
  },
  /** Nouveau PIN (généré par le serveur si `newPin` est absent). */
  resetPin(body: { phone: string; newPin?: string }) {
    return mapped(
      request("POST", "/api/admin/users/reset-pin", { body }),
      shape({ account: f.optObj(toAccount), newPin: f.str() }),
    );
  },

  /** Relie au compte les dossiers déposés sans compte avec son téléphone ou son e-mail (ambassadeur, partenaire, devis). */
  linkRecords(userId: string) {
    return mapped(
      request("POST", `/api/v1/identite/admin/comptes/${id(userId)}/rattachements`),
      shape({ user: f.optObj(toAdminUser), message: f.str() }),
    );
  },

  /* ---------- Profils métier ---------- */
  listProfiles() {
    return mapped(request("GET", "/api/admin/profiles"), shape({ profiles: f.list(toAdminProfile) }));
  },
  setProfileStatus(profileId: string, status: "ACTIVE" | "PENDING" | "SUSPENDED") {
    return mapped(
      request("PUT", `/api/admin/profiles/${id(profileId)}/status`, { body: { status } }),
      shape({ profile: f.optObj(toAdminProfile), user: f.optObj(toAdminUser) }),
    );
  },
  deleteProfile(profileId: string, confirmationPin: string) {
    return mapped(request("DELETE", `/api/admin/profiles/${id(profileId)}`, { body: { confirmationPin } }), empty);
  },
  async listTrash() {
    const [users, partners, prospects, ambassadors, products, courses, quotes] = await Promise.all([
      mapped(request("GET", "/api/admin/trash"), shape({ items: f.list(toAdminTrashItem) })),
      mapped(request("GET", "/api/admin/trash/partners"), shape({ items: f.list(toAdminTrashItem) })),
      mapped(request("GET", "/api/admin/trash/ambassador-prospects"), shape({ items: f.list(toAdminTrashItem) })),
      mapped(request("GET", "/api/admin/trash/ambassadors"), shape({ items: f.list(toAdminTrashItem) })),
      mapped(request("GET", "/api/admin/trash/products"), shape({ items: f.list(toAdminTrashItem) })),
      mapped(request("GET", "/api/admin/trash/courses"), shape({ items: f.list(toAdminTrashItem) })),
      mapped(request("GET", "/api/admin/trash/quotes"), shape({ items: f.list(toAdminTrashItem) })),
    ]);
    const failed = [users, partners, prospects, ambassadors, products, courses, quotes].find((result) => !result.ok);
    if (failed) return { ...failed, data: null };
    return {
      ok: true,
      status: 200,
      error: null,
      data: {
        items: [
          ...(users.data?.items ?? []),
          ...(partners.data?.items ?? []),
          ...(prospects.data?.items ?? []),
          ...(ambassadors.data?.items ?? []),
          ...(products.data?.items ?? []),
          ...(courses.data?.items ?? []),
          ...(quotes.data?.items ?? []),
        ],
      },
    };
  },
  restoreTrash(item: AdminTrashItemDTO) {
    const path =
      item.entityType === "USER"
        ? `/api/admin/trash/${id(item.id)}/restore`
        : item.entityType === "PARTNER"
          ? `/api/admin/trash/partners/${id(item.id)}/restore`
          : item.entityType === "PROSPECT"
            ? `/api/admin/trash/ambassador-prospects/${id(item.id)}/restore`
            : item.entityType === "AMBASSADOR"
              ? `/api/admin/trash/ambassadors/${id(item.id)}/restore`
            : item.entityType === "PRODUCT"
              ? `/api/admin/products/${id(item.id)}/restore`
              : item.entityType === "COURSE"
                ? `/api/admin/courses/${id(item.id)}/restore`
                : `/api/admin/quotes/${id(item.id)}/restore`;
    return mapped(request("POST", path), shape({ restored: f.optBool(), message: f.optStr() }));
  },
  purgeTrash(item: AdminTrashItemDTO, confirmationPin: string) {
    const path =
      item.entityType === "USER"
        ? `/api/admin/trash/${id(item.id)}`
        : item.entityType === "PARTNER"
          ? `/api/admin/trash/partners/${id(item.id)}`
          : item.entityType === "PROSPECT"
            ? `/api/admin/trash/ambassador-prospects/${id(item.id)}`
            : item.entityType === "AMBASSADOR"
              ? `/api/admin/trash/ambassadors/${id(item.id)}`
              : item.entityType === "PRODUCT"
                ? `/api/admin/trash/products/${id(item.id)}`
                : item.entityType === "COURSE"
                  ? `/api/admin/trash/courses/${id(item.id)}`
                  : `/api/admin/trash/quotes/${id(item.id)}`;
    return mapped(
      request("DELETE", path, { body: { confirmationPin } }),
      shape({ purged: f.optBool(), message: f.optStr() }),
    );
  },

  /* ---------- Sécurité ---------- */
  getSecuritySettings() {
    return mapped(request("GET", "/api/admin/security/settings"), settings);
  },
  saveSecuritySettings(body: SecuritySettingsDTO) {
    return mapped(request("POST", "/api/admin/security/settings", { body }), settings);
  },
  listBlockedIps() {
    return mapped(request("GET", "/api/admin/security/blocked-ips"), shape({ blockedIps: f.list(toBlockedIp) }));
  },
  unblockIp(ip: string) {
    return mapped(request("POST", "/api/admin/security/unblock", { body: { ip } }), empty);
  },

  /* ---------- Prestataires, audit ---------- */
  verifyProvider(providerId: string, verified: boolean) {
    return mapped(
      request("PUT", `/api/admin/providers/${id(providerId)}/verify`, { body: { verified } }),
      shape({ provider: f.optObj(toProfessional) }),
    );
  },
  auditLog(params: { limit?: number; action?: string; actorId?: string } = {}) {
    return mapped(request("GET", "/api/admin/audit-log", { query: params }), shape({ entries: f.list(toAuditEntry) }));
  },

  /* ---------- Academy : encaissements, retraits formateurs ---------- */
  listAcademyEnrollments(status: "EN_ATTENTE" | "PAYE" | "GRATUIT" | "ALL" = "EN_ATTENTE") {
    return mapped(
      request("GET", "/api/admin/academy/enrollments", { query: { status } }),
      shape({ enrollments: f.list(toAdminEnrollment) }),
    );
  },
  /** `enrollment` vaut null quand l'inscription est refusée (elle est supprimée). */
  decideEnrollment(enrollmentId: string, decision: "VALIDER" | "REFUSER") {
    return mapped(
      request("POST", `/api/admin/academy/enrollments/${id(enrollmentId)}/decision`, { body: { decision } }),
      shape({ enrollment: f.nullable(toAdminEnrollment) }),
    );
  },
  listTrainerPayouts(status: "EN_ATTENTE" | "PAYE" | "REJETE" | "ALL" = "EN_ATTENTE") {
    return mapped(
      request("GET", "/api/admin/academy/payouts", { query: { status } }),
      shape({ payouts: f.list(toAdminTrainerPayout) }),
    );
  },
  /** Façade de TraiterReversement (paiements) : PAYE exige transactionRef, REJETE un motif (note ≥ 5). */
  processTrainerPayout(
    payoutId: string,
    body: { decision: "PAYE" | "REJETE"; transactionRef?: string; note?: string },
  ) {
    return mapped(
      request("POST", `/api/admin/academy/payouts/${id(payoutId)}/process`, { body }),
      shape({ payout: f.optObj(toAdminTrainerPayout) }),
    );
  },

  /* ---------- Parcourir les espaces / Voir comme ---------- */
  listSpaces() {
    return mapped(request("GET", "/api/admin/spaces"), shape({ spaces: f.list(toSpaceEntry) }));
  },
  /**
   * Ouvre une consultation en lecture seule : le serveur pose le cookie httpOnly `sat_consultation` (la session
   * admin `sat_session` reste intacte). Le `store` relit ensuite l'état par `authApi.restoreSession()`.
   */
  startViewAs(userId: string) {
    return mapped(request("POST", `/api/admin/view-as/${id(userId)}`), toViewAsSession);
  },
  /** Journalise la fin et efface `sat_consultation` (la session admin reprend) ; le `store` relit ensuite l'état. */
  stopViewAs() {
    return mapped(request("POST", "/api/admin/view-as/stop"), toViewAsStop);
  },
};

/** Erreurs par champ d'une réponse 400/409 (pour `setServerErrors`). */
export function fieldErrorsOf(res: ApiResult<unknown>): Record<string, string> | null {
  const data = res.data as FieldErrorsBody | null;
  return !res.ok && data?.fieldErrors && typeof data.fieldErrors === "object" ? data.fieldErrors : null;
}
