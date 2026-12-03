/** Service PIN : hachage du PIN, normalisation du numéro et conversion du compte serveur. */
import type { AccountDTO } from "@/services/api/contract/types";
import type { UserAccountSecurity } from "./types";

// Fonction de hachage cryptographique SHA-256 côté client via Web Crypto
export async function hashPin(pin: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(`SEN-AURA-SALT-${pin.trim()}`);
  if (typeof window !== "undefined" && window.crypto && window.crypto.subtle) {
    const hashBuffer = await window.crypto.subtle.digest("SHA-256", data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
  }
  // Fallback simple si indisponible
  let hash = 0;
  for (let i = 0; i < pin.length; i++) {
    hash = (hash << 5) - hash + pin.charCodeAt(i);
    hash |= 0;
  }
  return `hash_${Math.abs(hash)}`;
}

/** Compte renvoyé par le serveur → forme utilisée par les écrans d'authentification. */
export function fromServerAccount(a: AccountDTO): UserAccountSecurity {
  return {
    id: a.id,
    phone: a.phone,
    cleanPhone: a.cleanPhone,
    email: a.email,
    pinHash: "",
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
