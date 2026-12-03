/** Service PIN : existence d'un compte, connexion, changement et réinitialisation du PIN. */
import type { UserRole } from "@/services/api/contract/types";
import { authApi } from "@/services/api/endpoints/auth";
import { adminApi } from "@/services/api/endpoints/admin";
import { fromServerAccount, sanitizePhone } from "./helpers";
import type { UserAccountSecurity } from "./types";

/**
 * Vérifie si un compte existe pour ce numéro de téléphone
 */
export async function checkAccountExists(phone: string): Promise<{ exists: boolean; account?: UserAccountSecurity }> {
  const cleanPhone = sanitizePhone(phone);
  if (!cleanPhone) return { exists: false };
  // Les comptes ne sont jamais mis en cache côté application.
  return { exists: false };
}

/**
 * Authentifie un utilisateur avec son numéro et son Code PIN secret
 */
export async function authenticate(
  phone: string,
  pin: string,
): Promise<{
  success: boolean;
  error?: string;
  account?: UserAccountSecurity;
  locked?: boolean;
}> {
  const cleanPhone = sanitizePhone(phone);
  if (!cleanPhone) {
    return { success: false, error: "Veuillez entrer votre numéro de téléphone." };
  }

  const res = await authApi.verifyPin(cleanPhone, pin);
  if (res.ok && res.data?.account) {
    return { success: true, account: fromServerAccount(res.data.account) };
  }
  if (res.status === 404) {
    return {
      success: false,
      error: "Ce numéro n'a pas encore de compte configuré. Créez votre compte en définissant votre code PIN.",
    };
  }
  if (res.status === 401) return { success: false, error: res.error || "Code PIN incorrect." };
  if (res.status === 403) return { success: false, locked: true, error: res.error || "Accès temporairement bloqué." };
  return {
    success: false,
    error:
      res.status === 0
        ? "Le service de connexion est momentanément indisponible. Réessayez dans quelques instants."
        : res.error || "Impossible de vérifier ce compte pour le moment. Réessayez dans quelques instants.",
  };
}

/**
 * Met à jour le code PIN secret d'un utilisateur
 */
export async function updatePin(
  phone: string,
  oldPin: string,
  newPin: string,
): Promise<{ success: boolean; error?: string }> {
  // Le serveur vérifie l'ancien PIN (avec la même protection anti-force brute que la connexion).
  void phone;
  const res = await authApi.updatePin(oldPin, newPin);
  return res.ok
    ? { success: true }
    : { success: false, error: res.error || "Erreur lors de la mise à jour du code PIN." };
}

/**
 * Réinitialisation Administrative d'un Code PIN (Suite à demande WhatsApp)
 * Génère un nouveau PIN et le réinitialise via le serveur administrateur.
 */
export async function adminResetPin(params: {
  phone: string;
  newPin?: string;
  fullName?: string;
  role?: UserRole;
}): Promise<{
  success: boolean;
  newPin: string;
  account: UserAccountSecurity;
  error?: string;
}> {
  const cleanPhone = sanitizePhone(params.phone);
  if (!cleanPhone || cleanPhone.length < 8) {
    return {
      success: false,
      newPin: "",
      account: {} as any,
      error: "Numéro de téléphone sénégalais invalide.",
    };
  }

  // PIN généré par le serveur si absent (4 chiffres, non trivial) ; règles : adminResetPinSchema.
  const res = await adminApi.resetPin({ phone: cleanPhone, newPin: params.newPin || undefined });
  return res.ok && res.data?.account && res.data.newPin
    ? { success: true, newPin: res.data.newPin, account: fromServerAccount(res.data.account) }
    : {
        success: false,
        newPin: "",
        account: {} as UserAccountSecurity,
        error: res.error || "Réinitialisation impossible.",
      };
}
