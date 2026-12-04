/** Outils communs aux handlers du faux serveur. */
import type { AccountDTO } from "../../../contract/types";
import type { MockDbData, MockUser } from "../db";
import type { PayoutOrigin } from "../../../contract/domains/baremes.schemas";
import { payoutRule } from "./baremes/state";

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

/** Retrait minimum du barème de retrait en vigueur de l'origine (Paramètres → Barèmes). */
export const minWithdrawal = (db: MockDbData, origin: PayoutOrigin) => payoutRule(db, origin).minimumFCFA;

/** Maximum par demande du barème de retrait en vigueur : message de refus si dépassé, sinon null. */
export function overMaxWithdrawal(db: MockDbData, origin: PayoutOrigin, amountFCFA: number): string | null {
  const max = payoutRule(db, origin).maximumFCFA;
  return amountFCFA > max ? `Montant maximum par demande : ${max.toLocaleString("fr-FR")} FCFA.` : null;
}

export const isObject = (value: unknown): value is Record<string, any> =>
  !!value && typeof value === "object" && !Array.isArray(value);

export const str = (value: unknown, max = 255): string => (typeof value === "string" ? value.trim().slice(0, max) : "");
