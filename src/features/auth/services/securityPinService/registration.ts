/** Service PIN : unicité du numéro / de l'e-mail et création de compte. */
import type { ProAccountStatus, UserRole } from "@/services/api/contract/types";
import { authApi } from "@/services/api/endpoints/auth";
import { notificationsApi } from "@/services/api/endpoints/notifications";
import { readAmbassadorReferrer } from "@/services/api/endpoints/referral";
import { fromServerAccount, hashPin, sanitizePhone } from "./helpers";
import type { UserAccountSecurity } from "./types";

/**
 * Vérifie rigoureusement l'unicité du numéro de téléphone et de l'email
 * à travers 3 couches : Cache Local, Base Cloud Firestore et Base Neon PostgreSQL.
 */
export async function checkUniqueness(params: { phone: string; email?: string; excludePhone?: string }): Promise<{
  available: boolean;
  isPhoneTaken: boolean;
  isEmailTaken: boolean;
  error?: string;
}> {
  const cleanPhone = sanitizePhone(params.phone);
  const cleanEmail = params.email ? params.email.trim().toLowerCase() : "";
  let isPhoneTaken = false;
  let isEmailTaken = false;

  const res = await authApi.checkUniqueness(cleanPhone, cleanEmail);
  if (res.ok && res.data && !res.data.available) {
    isPhoneTaken = res.data.isPhoneTaken;
    isEmailTaken = res.data.isEmailTaken;
  }

  if (isPhoneTaken && isEmailTaken) {
    return {
      available: false,
      isPhoneTaken: true,
      isEmailTaken: true,
      error: "Ce numéro de téléphone et cette adresse email sont déjà associés à un compte existant.",
    };
  }

  if (isPhoneTaken) {
    return {
      available: false,
      isPhoneTaken: true,
      isEmailTaken: false,
      error:
        "Ce numéro de téléphone est déjà associé à un compte existant. Veuillez vous connecter ou réinitialiser votre code PIN.",
    };
  }

  if (isEmailTaken) {
    return {
      available: false,
      isPhoneTaken: false,
      isEmailTaken: true,
      error: "Cette adresse email est déjà enregistrée sur un autre compte.",
    };
  }

  return {
    available: true,
    isPhoneTaken: false,
    isEmailTaken: false,
  };
}

/**
 * Crée un nouveau compte sécurisé avec code PIN secret et vérification stricte d'unicité
 */
export async function registerAccount(params: {
  phone: string;
  email?: string;
  fullName: string;
  pin: string;
  role: UserRole;
  region: string;
  activateFreeTrial?: boolean;
}): Promise<{ success: boolean; error?: string; account?: UserAccountSecurity }> {
  const cleanPhone = sanitizePhone(params.phone);
  if (!cleanPhone || cleanPhone.length < 8) {
    return { success: false, error: "Numéro de téléphone invalide." };
  }

  if (!params.pin || params.pin.length < 4) {
    return { success: false, error: "Le Code PIN doit comporter au moins 4 chiffres." };
  }

  const cleanEmail = params.email ? params.email.trim().toLowerCase() : "";

  // VÉRIFICATION D'UNICITÉ CÔTÉ CODE ET CÔTÉ BASE DE DONNÉES
  const uniqueness = await checkUniqueness({
    phone: cleanPhone,
    email: cleanEmail,
  });

  if (!uniqueness.available) {
    return {
      success: false,
      error: uniqueness.error || "Un compte avec ces identifiants existe déjà.",
    };
  }

  const pinHash = await hashPin(params.pin);
  const now = new Date().toISOString();

  // Gestion du statut pour les comptes professionnels
  let proStatus: ProAccountStatus | undefined = undefined;
  let proApproved = false;
  let trialExpiresAt: string | undefined = undefined;
  let proFreeTrialActive = false;

  if (params.role === "PROFESSIONAL" || params.role === "FORMATEUR" || params.role === "VENDEUR") {
    // Always set newly registered Pro accounts to PENDING by default
    proStatus = "EN_ATTENTE";
    proApproved = false;
    proFreeTrialActive = false;

    // Log mock receipt notification to console as requested
    console.log(
      `%c[NOTIFICATION: APPLICATION RECEIVED]%c Confirmation of receipt sent to Pro: Application received for ${params.fullName.trim() || cleanPhone} (+221 ${cleanPhone}) - Role: ${params.role}. Status: 'PENDING'. Under review by SEN AURA TECH Admin.`,
      "background: #f59e0b; color: #000; font-weight: bold; padding: 2px 6px; border-radius: 4px;",
      "color: #f59e0b; font-weight: bold;",
    );
  }

  const account: UserAccountSecurity = {
    phone: `+221 ${cleanPhone}`,
    cleanPhone,
    email: cleanEmail || undefined,
    pinHash,
    fullName: params.fullName.trim() || `Utilisateur ${cleanPhone}`,
    role: params.role || "CLIENT",
    region: params.region || "Dakar",
    createdAt: now,
    lastLoginAt: now,
    failedAttempts: 0,
    lockedUntil: null,
    proStatus,
    proApproved,
    trialExpiresAt,
    proFreeTrialActive,
  };

  // Création du compte côté serveur : ouvre aussi la session (cookie httpOnly posé par le serveur, aucun jeton).
  // Parrain mémorisé depuis un lien ?amb= : un code non retenu est ignoré sans erreur par le serveur.
  const created = await authApi.register({
    fullName: account.fullName,
    phone: cleanPhone,
    email: account.email,
    pin: params.pin,
    role: account.role,
    region: account.region,
    referrerCode: readAmbassadorReferrer()?.code,
  });
  if (!created.ok || !created.data?.account) {
    return { success: false, error: created.error || "Impossible de créer le compte pour le moment." };
  }
  Object.assign(account, fromServerAccount(created.data.account));

  // Accusé de réception pro (uniquement une fois le compte réellement créé).
  if (account.role === "PROFESSIONAL" || account.role === "FORMATEUR" || account.role === "VENDEUR") {
    void notificationsApi.proReceipt({
      phone: account.phone,
      fullName: account.fullName,
      email: account.email || "",
      role: account.role,
      status: "PENDING",
    });
  }

  return { success: true, account };
}
