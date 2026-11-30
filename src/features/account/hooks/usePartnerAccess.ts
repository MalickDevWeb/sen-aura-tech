import { useEffect, useState } from "react";
import { partnersApi } from "@/services/api/endpoints/partners";

/**
 * Le compte connecté est-il un partenaire enregistré ? (GET /api/partners/me répond 200.)
 * Sert à afficher l'entrée « Espace partenaire » dans le menu Client. Aucun rôle dédié n'existe encore.
 */
export function usePartnerAccess(userId: string | undefined, enabled: boolean): boolean {
  const [isPartner, setIsPartner] = useState(false);
  useEffect(() => {
    if (!enabled || !userId) {
      setIsPartner(false);
      return;
    }
    let alive = true;
    partnersApi.me().then((res) => {
      if (alive) setIsPartner(Boolean(res.ok && res.data?.partner));
    });
    return () => {
      alive = false;
    };
  }, [userId, enabled]);
  return isPartner;
}
