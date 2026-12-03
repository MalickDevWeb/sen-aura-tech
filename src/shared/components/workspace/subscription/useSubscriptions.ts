/**
 * Données d'abonnement servies par le serveur (contexte abonnements, routes v1) :
 * catalogue des formules (prix fixés par le serveur) et abonnements d'un profil du compte.
 */
import { useCallback, useEffect, useState } from "react";
import { subscriptionsApi } from "@/services/api/endpoints/abonnements";
import type {
  PlanProfileType,
  SubscriptionPlanDTO,
  SubscriptionRowDTO,
} from "@/services/api/contract/domains/abonnements";

/** Formules du catalogue ; `profileType` absent = toutes. `enabled: false` = rien à charger. */
export function useSubscriptionPlans(profileType?: PlanProfileType, enabled = true) {
  const [plans, setPlans] = useState<SubscriptionPlanDTO[]>([]);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    setLoading(true);
    void subscriptionsApi.plans(profileType).then((r) => {
      if (!alive) return;
      setPlans(r.ok ? (r.data?.plans ?? []) : []);
      setError(r.ok ? "" : r.error || "Les formules n'ont pas pu être chargées.");
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [profileType, enabled]);

  return { plans, loading, error };
}

/** Abonnements d'un profil du compte : en cours, demande en attente de paiement et historique. */
export function useProfileSubscriptions(profileType?: PlanProfileType) {
  const [rows, setRows] = useState<SubscriptionRowDTO[]>([]);
  const [loading, setLoading] = useState(!!profileType);
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    if (!profileType) return;
    setLoading(true);
    const r = await subscriptionsApi.mine();
    setRows(r.ok ? (r.data?.subscriptions ?? []).filter((s) => s.profile_type === profileType) : []);
    setError(r.ok ? "" : r.error || "Votre abonnement n'a pas pu être chargé.");
    setLoading(false);
  }, [profileType]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const pending = rows.find((s) => s.status === "PENDING_PAYMENT");
  const current =
    rows.find((s) => s.status === "ACTIVE" || s.status === "TRIAL") ??
    rows.find((s) => s.status !== "PENDING_PAYMENT") ??
    rows[0];
  return { rows, current, pending, loading, error, reload };
}
