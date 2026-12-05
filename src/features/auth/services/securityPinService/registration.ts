/** Service PIN : unicité du numéro / de l'e-mail et création de compte. */
import type { UserRole } from "@/services/api/contract/types";
import { authApi } from "@/services/api/endpoints/auth";
import { notificationsApi } from "@/services/api/endpoints/notifications";
import { readAmbassadorReferrer } from "@/services/api/endpoints/referral";
import { fromServerAccount, sanitizePhone } from "./helpers";
import type { UserAccountSecurity } from "./types";

/**
 * Vérifie auprès du serveur que le numéro de téléphone et l'e-mail ne sont pas déjà utilisés.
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

  // Création du compte côté serveur : ouvre aussi la session (cookie httpOnly posé par le serveur, aucun jeton).
  // Parrain mémorisé depuis un lien ?amb= : un code non retenu est ignoré sans erreur par le serveur.
  // Le PIN n'est envoyé qu'au serveur (HTTPS), qui le hache ; le navigateur n'en garde rien.
  const created = await authApi.register({
    fullName: params.fullName.trim() || `Utilisateur ${cleanPhone}`,
    phone: cleanPhone,
    email: cleanEmail || undefined,
    pin: params.pin,
    role: params.role || "CLIENT",
    region: params.region || "Dakar",
    referrerCode: readAmbassadorReferrer()?.code,
  });
  if (!created.ok || !created.data?.account) {
    return { success: false, error: created.error || "Impossible de créer le compte pour le moment." };
  }
  const account = fromServerAccount(created.data.account);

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
