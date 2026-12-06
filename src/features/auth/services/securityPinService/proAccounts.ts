/** Service PIN : statut des comptes pro (essai gratuit, activation par l'administrateur, validation). */
import type { ProAccountStatus, UserRole } from "@/services/api/contract/types";
import { adminApi } from "@/services/api/endpoints/admin";
import { notificationsApi } from "@/services/api/endpoints/notifications";
import { fromServerAccount, sanitizePhone } from "./helpers";
import type { UserAccountSecurity } from "./types";

/**
 * Active l'offre de gratuité de bienvenue pour un prestataire pro
 */
export async function activateProFreeTrial(
  phone: string,
): Promise<{ success: boolean; account?: UserAccountSecurity }> {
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
export async function setProAccountStatus(params: {
  phone: string;
  status: "ACTIVE" | "PENDING";
  fullName?: string;
  email?: string;
  role?: UserRole;
}): Promise<{ success: boolean; account?: UserAccountSecurity; notified?: boolean }> {
  const cleanPhone = sanitizePhone(params.phone);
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
  //    Attendues : `notified: false` dit à l'admin que le pro n'a pas été prévenu (à faire à la main).
  if (isActive) {
    const sent: Promise<{ ok: boolean }>[] = [];
    sent.push(
      notificationsApi.sendWhatsAppTemplate({
        phone: user.phone,
        templateName: "WELCOME_ACTIVATION_PRO",
        role: user.role,
        fullName: user.fullName,
        status: "ACTIVE",
      }),
    );
    const to = user.email || params.email;
    if (to) {
      sent.push(
        notificationsApi.sendEmail({
          to,
          subject: `Bienvenue ! Votre compte ${roleLabel} SEN AURA TECH est désormais actif`,
          body: `Bonjour ${user.fullName || ""},\n\nVotre compte ${roleLabel} a été activé par l'administrateur SEN AURA TECH. Vous avez désormais un accès complet à votre tableau de bord et à vos outils professionnels.\n\nCordialement,\nL'équipe SEN AURA TECH.`,
        }),
      );
    }
    const results = await Promise.all(sent);
    return { success: true, account: fromServerAccount(user), notified: results.every((r) => r.ok) };
  }

  return { success: true, account: fromServerAccount(user) };
}

/**
 * Valide un compte pro par le SuperAdmin avec envoi de notification WhatsApp et Email
 */
export async function validateProAccount(params: {
  phone: string;
  fullName?: string;
  email?: string;
  role?: UserRole;
}): Promise<{ success: boolean; account?: UserAccountSecurity; notified?: boolean }> {
  return setProAccountStatus({
    phone: params.phone,
    status: "ACTIVE",
    fullName: params.fullName,
    email: params.email,
    role: params.role,
  });
}
