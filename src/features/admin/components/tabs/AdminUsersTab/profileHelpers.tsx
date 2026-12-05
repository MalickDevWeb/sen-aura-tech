/** Profils professionnels (admin) : libellés des statuts et « Prévenir sur WhatsApp » après une décision. */
import React from "react";
import { profileActivatedMessage, profileSuspendedMessage } from "@/services/notifications";
import { WhatsAppNotifyButton, whatsAppNotifyAction } from "@/shared/components/WhatsAppNotifyButton";
import type { AdminProfile, ProfileStatus } from "../../../hooks/useAdminData";
import { ROLE_LABELS } from "../../../types";

export const PROFILE_STATUS: Record<string, string> = {
  ACTIVE: "ACTIVE",
  PENDING: "EN_ATTENTE",
  SUSPENDED: "SUSPENDED",
};
/** Libellés français des statuts d'abonnement (jamais le code brut). */
export const SUBSCRIPTION_STATUS: Record<string, string> = {
  ACTIVE: "actif",
  TRIAL: "essai",
  EXPIRED: "expiré",
  PENDING_PAYMENT: "paiement à confirmer",
  SUSPENDED: "suspendu",
};

/** Message adapté au statut du profil ; vide quand il est remis en attente (rien à annoncer). */
export function profileDecisionMessage(p: AdminProfile, status: ProfileStatus = p.status as ProfileStatus): string {
  const name = p.full_name || p.display_name || "";
  const label = ROLE_LABELS[p.profile_type] ?? p.profile_type;
  if (status === "ACTIVE") return profileActivatedMessage(name, label);
  if (status === "SUSPENDED") return profileSuspendedMessage(name, label);
  return "";
}

/** Bouton du bandeau de succès, juste après l'activation ou la suspension. */
export const profileNotifyButton = (p: AdminProfile, status: ProfileStatus) => (
  <WhatsAppNotifyButton phone={p.phone} message={profileDecisionMessage(p, status)} />
);

/** Action de ligne : prévenir plus tard le titulaire d'un profil activé ou suspendu. */
export const profileNotifyRowAction = whatsAppNotifyAction<AdminProfile>(
  (p) => p.phone,
  (p) => profileDecisionMessage(p),
);
