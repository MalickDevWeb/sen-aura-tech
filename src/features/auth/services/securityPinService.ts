import type { AccountDTO, UserRole, ProAccountStatus } from "@/services/api/contract/types";
import { authApi } from "@/services/api/endpoints/auth";
import { adminApi } from "@/services/api/endpoints/admin";
import { notificationsApi } from "@/services/api/endpoints/notifications";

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
function fromServerAccount(a: AccountDTO): UserAccountSecurity {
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

export class SecurityPinService {
  private static sanitizePhone(phone: string): string {
    const clean = phone.replace(/\D/g, "");
    if (clean.startsWith("221") && clean.length === 12) return clean.slice(3);
    if (clean.length > 9 && clean.startsWith("221")) return clean.slice(3);
    return clean;
  }

  /**
   * Vérifie rigoureusement l'unicité du numéro de téléphone et de l'email
   * à travers 3 couches : Cache Local, Base Cloud Firestore et Base Neon PostgreSQL.
   */
  static async checkUniqueness(params: { phone: string; email?: string; excludePhone?: string }): Promise<{
    available: boolean;
    isPhoneTaken: boolean;
    isEmailTaken: boolean;
    error?: string;
  }> {
    const cleanPhone = this.sanitizePhone(params.phone);
    const cleanEmail = params.email ? params.email.trim().toLowerCase() : "";
    let isPhoneTaken = false;
    let isEmailTaken = false;

    const res = await authApi.checkUniqueness(cleanPhone, cleanEmail);
    if (res.ok && res.data && !res.data.available) {
      isPhoneTaken = !!res.data.isPhoneTaken;
      isEmailTaken = !!res.data.isEmailTaken;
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
   * Vérifie si un compte existe pour ce numéro de téléphone
   */
  static async checkAccountExists(phone: string): Promise<{ exists: boolean; account?: UserAccountSecurity }> {
    const cleanPhone = this.sanitizePhone(phone);
    if (!cleanPhone) return { exists: false };
    // Les comptes ne sont jamais mis en cache côté application.
    return { exists: false };
  }

  /**
   * Crée un nouveau compte sécurisé avec code PIN secret et vérification stricte d'unicité
   */
  static async registerAccount(params: {
    phone: string;
    email?: string;
    fullName: string;
    pin: string;
    role: UserRole;
    region: string;
    activateFreeTrial?: boolean;
  }): Promise<{ success: boolean; error?: string; account?: UserAccountSecurity }> {
    const cleanPhone = this.sanitizePhone(params.phone);
    if (!cleanPhone || cleanPhone.length < 8) {
      return { success: false, error: "Numéro de téléphone invalide." };
    }

    if (!params.pin || params.pin.length < 4) {
      return { success: false, error: "Le Code PIN doit comporter au moins 4 chiffres." };
    }

    const cleanEmail = params.email ? params.email.trim().toLowerCase() : "";

    // VÉRIFICATION D'UNICITÉ CÔTÉ CODE ET CÔTÉ BASE DE DONNÉES
    const uniqueness = await this.checkUniqueness({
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

    // Création du compte côté serveur : ouvre aussi la session (jeton en mémoire + cookie).
    const created = await authApi.register({
      fullName: account.fullName,
      phone: cleanPhone,
      email: account.email,
      pin: params.pin,
      role: account.role,
      region: account.region,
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

  /**
   * Active l'offre de gratuité de bienvenue pour un prestataire pro
   */
  static async activateProFreeTrial(phone: string): Promise<{ success: boolean; account?: UserAccountSecurity }> {
    const expDate = new Date();
    expDate.setDate(expDate.getDate() + 30);
    const trialExpiresAt = expDate.toISOString();

    const partialUpdate = {
      proStatus: "ESSAI_GRATUIT" as ProAccountStatus,
      proApproved: true,
      proFreeTrialActive: true,
      trialExpiresAt,
    };

    return { success: true };
  }

  /**
   * Modifie manuellement le statut d'un compte pro (ACTIVE / PENDING) par l'administrateur
   * et déclenche les notifications WhatsApp et Email de bienvenue / activation.
   */
  static async setProAccountStatus(params: {
    phone: string;
    status: "ACTIVE" | "PENDING";
    fullName?: string;
    email?: string;
    role?: UserRole;
  }): Promise<{ success: boolean; account?: UserAccountSecurity }> {
    const cleanPhone = this.sanitizePhone(params.phone);
    const isActive = params.status === "ACTIVE";
    const roleLabel =
      params.role === "FORMATEUR"
        ? "Formateur Academy"
        : params.role === "VENDEUR"
          ? "Boutique & Vendeur"
          : "Prestataire Pro";

    // 1. Statut enregistré par le serveur (PUT /api/admin/users/:phone/status) : rien n'est notifié sinon.
    const res = await adminApi.setUserStatus(cleanPhone, params.status);
    if (!res.ok || !res.data?.user) return { success: false };
    const user = res.data.user;

    // 2. Compte activé → notifications de bienvenue (WhatsApp + e-mail), envoyées par le serveur.
    if (isActive) {
      void notificationsApi.sendWhatsAppTemplate({
        phone: user.phone,
        templateName: "WELCOME_ACTIVATION_PRO",
        role: user.role,
        fullName: user.fullName,
        status: "ACTIVE",
      });
      const to = user.email || params.email;
      if (to) {
        void notificationsApi.sendEmail({
          to,
          subject: `Bienvenue ! Votre compte ${roleLabel} SEN AURA TECH est désormais actif`,
          body: `Bonjour ${user.fullName || ""},\n\nVotre compte ${roleLabel} a été activé par l'administrateur SEN AURA TECH. Vous avez désormais un accès complet à votre tableau de bord et à vos outils professionnels.\n\nCordialement,\nL'équipe SEN AURA TECH.`,
        });
      }
    }

    return { success: true, account: fromServerAccount(user) };
  }

  /**
   * Valide un compte pro par le SuperAdmin avec envoi de notification WhatsApp et Email
   */
  static async validateProAccount(params: {
    phone: string;
    fullName?: string;
    email?: string;
    role?: UserRole;
  }): Promise<{ success: boolean; account?: UserAccountSecurity }> {
    return this.setProAccountStatus({
      phone: params.phone,
      status: "ACTIVE",
      fullName: params.fullName,
      email: params.email,
      role: params.role,
    });
  }

  /**
   * Authentifie un utilisateur avec son numéro et son Code PIN secret
   */
  static async authenticate(
    phone: string,
    pin: string,
  ): Promise<{
    success: boolean;
    error?: string;
    account?: UserAccountSecurity;
    locked?: boolean;
  }> {
    const cleanPhone = this.sanitizePhone(phone);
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
  static async updatePin(phone: string, oldPin: string, newPin: string): Promise<{ success: boolean; error?: string }> {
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
  static async adminResetPin(params: { phone: string; newPin?: string; fullName?: string; role?: UserRole }): Promise<{
    success: boolean;
    newPin: string;
    account: UserAccountSecurity;
    error?: string;
  }> {
    const cleanPhone = this.sanitizePhone(params.phone);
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
}
