/** Service PIN : normalisation du numéro et conversion du compte serveur. */
import type { AccountDTO } from "@/services/api/contract/types";
import type { UserAccountSecurity } from "./types";

/** Compte renvoyé par le serveur → forme utilisée par les écrans d'authentification. */
export function fromServerAccount(a: AccountDTO): UserAccountSecurity {
  return {
    id: a.id,
    phone: a.phone,
    cleanPhone: a.cleanPhone,
    email: a.email,
    fullName: a.fullName,
    role: a.role,
    region: a.region,
    createdAt: a.createdAt || new Date().toISOString(),
    lastLoginAt: new Date().toISOString(),
    failedAttempts: 0,
    lockedUntil: null,
    proStatus: a.proStatus,
    proApproved: a.proApproved,
    trialExpiresAt: a.trialExpiresAt,
    proFreeTrialActive: a.proFreeTrialActive,
  };
}

/** Numéro sénégalais sans indicatif (+221) ni caractères non numériques. */
export function sanitizePhone(phone: string): string {
  const clean = phone.replace(/\D/g, "");
  if (clean.startsWith("221") && clean.length === 12) return clean.slice(3);
  if (clean.length > 9 && clean.startsWith("221")) return clean.slice(3);
  return clean;
}
