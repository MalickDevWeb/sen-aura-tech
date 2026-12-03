/** Outils communs aux handlers du faux serveur. */
import type { AccountDTO } from "../../../contract/types";
import type { MockDbData, MockUser } from "../db";

/** Compte renvoyé au client (connexion, restauration de session, inscription). Jamais le PIN. */
export function toAccount(user: MockUser): AccountDTO {
  return {
    id: user.id,
    phone: user.phone,
    cleanPhone: user.cleanPhone,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    region: user.region,
    proStatus: user.proStatus,
    proApproved: user.proApproved,
    trialExpiresAt: user.trialExpiresAt,
    proFreeTrialActive: user.proFreeTrialActive,
    createdAt: user.createdAt,
  };
}

export const PIN_PATTERN = /^\d{4,6}$/;

/**
 * Taux / montant réglé par l'admin (Paramètres → Commissions), sinon la valeur par défaut.
 * Le futur backend lira les mêmes réglages en base.
 */
export function siteCommission(db: MockDbData, key: string, fallback: number): number {
  const v = Number((db.config?.site as { commissions?: Record<string, unknown> } | null)?.commissions?.[key]);
  return Number.isFinite(v) && v >= 0 ? v : fallback;
}

/**
 * Inscriptions ouvertes ? (Admin → Pilotage → Sécurité et maintenance → Inscriptions). Absent = ouvert.
 * `kind` : CLIENT, PRO (prestataire / vendeur), FORMATEUR, AMBASSADOR.
 */
export function registrationsOpen(db: MockDbData, kind: "CLIENT" | "PRO" | "FORMATEUR" | "AMBASSADOR"): boolean {
  const sec = (db.config?.site as { security?: Record<string, unknown> } | null)?.security;
  const key = {
    CLIENT: "allowClientRegistrations",
    PRO: "allowProRegistrations",
    FORMATEUR: "allowFormateurRegistrations",
    AMBASSADOR: "allowAmbassadorRegistrations",
  }[kind];
  return sec?.[key] !== false;
}
export const REGISTRATIONS_CLOSED =
  "Les inscriptions sont momentanément fermées. Réessayez plus tard ou contactez SEN AURA TECH.";

/** Retrait minimum commun (ambassadeurs, prestataires, formateurs). */
export const minWithdrawal = (db: MockDbData) => siteCommission(db, "minWithdrawalAmountFCFA", 5000);

export const isObject = (value: unknown): value is Record<string, any> =>
  !!value && typeof value === "object" && !Array.isArray(value);

export const str = (value: unknown, max = 255): string => (typeof value === "string" ? value.trim().slice(0, max) : "");
