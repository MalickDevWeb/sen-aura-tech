import { useState } from "react";
import { UserRole } from "@/services/api/contracts";
import { store } from "@/shared/state/store";

export const useDashboardProAccess = (role: UserRole) => {
  const [proRoleActivations, setProRoleActivations] = useState<
    Record<string, { active: boolean; paymentInfo: string }>
  >({
    FORMATEUR: { active: true, paymentInfo: "Compte activé & validé par SuperAdmin (Accès Complet)" },
    VENDEUR: { active: true, paymentInfo: "Compte activé & validé par SuperAdmin (Accès Complet)" },
    PROFESSIONAL: { active: true, paymentInfo: "Compte activé & validé par SuperAdmin (Accès Complet)" },
    AMBASSADOR: { active: true, paymentInfo: "Réseau Ambassadeur Gratuit (Membre Actif)" },
  });

  const isRoleActive = (r: string) => {
    if (r === "CLIENT" || r === "ADMIN" || r === "AMBASSADOR") return true;
    if (store.currentUser?.role === r) {
      const u = store.currentUser;
      if (u.proStatus === "ESSAI_GRATUIT" && u.trialExpiresAt) {
        const expired = new Date(u.trialExpiresAt) < new Date();
        if (expired) return false;
        return true;
      }
      if (u.proStatus === "ACTIF_ABONNE" || u.proApproved) return true;
      if (u.proStatus === "EN_ATTENTE" && !u.proApproved) return false;
    }
    return proRoleActivations[r]?.active ?? true;
  };

  const getProBannerState = (): "pending" | "expired" | "active" => {
    const u = store.currentUser;
    if (!u || role === "CLIENT" || role === "ADMIN" || role === "AMBASSADOR") return "active";
    if (u.proStatus === "ACTIF_ABONNE" || u.proApproved) return "active";
    if (u.proStatus === "ESSAI_GRATUIT" && u.trialExpiresAt) {
      const expired = new Date(u.trialExpiresAt) < new Date();
      if (!expired) return "active";
      return "expired";
    }
    if (u.proStatus === "EN_ATTENTE" || !u.proStatus) return "pending";
    return "active";
  };

  return {
    proRoleActivations,
    setProRoleActivations,
    isRoleActive,
    getProBannerState,
    proBannerState: getProBannerState(),
  };
};
