/** Service PIN : forme du compte utilisée par les écrans d'authentification. */
import type { ProAccountStatus, UserRole } from "@/services/api/contract/types";

export interface UserAccountSecurity {
  id?: string;
  phone: string;
  cleanPhone: string;
  email?: string;
  pinHash: string; // SHA-256 du code PIN secret
  fullName: string;
  role: UserRole;
  region: string;
  createdAt: string;
  lastLoginAt: string;
  failedAttempts: number;
  lockedUntil: number | null; // Timestamp si verrouillé
  securityQuestion?: string;
  securityAnswerHash?: string;
  proStatus?: ProAccountStatus;
  proApproved?: boolean;
  trialExpiresAt?: string;
  proFreeTrialActive?: boolean;
}
