import confetti from "canvas-confetti";
import { sessionActions } from "@/shared/shell";
import type { UserRole } from "@/services/api/contracts";
import { SecurityPinService } from "../../services/securityPinService";
import { AUTH_CONFETTI_COLORS } from "../authShared";

type ExistingAccount = NonNullable<Awaited<ReturnType<typeof SecurityPinService.authenticate>>["account"]>;

/**
 * Numéro déjà inscrit et code PIN correct : connexion directe au compte existant.
 * À attendre (`await`) avant `onSuccess` : la connexion annonce le nouveau rôle de façon asynchrone.
 */
export function loginExistingAccount(
  account: ExistingAccount,
  phone: string,
  pin: string,
  fallback: { fullName: string; role: UserRole; region: string },
) {
  confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 }, colors: AUTH_CONFETTI_COLORS });
  return sessionActions.loginWithPhone(
    phone,
    account.fullName || fallback.fullName,
    account.role || fallback.role,
    account.region || fallback.region,
    pin,
    account.proStatus,
    account.trialExpiresAt,
    account.proApproved,
    account.id,
    account.email,
  );
}
