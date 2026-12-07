import { useCallback, useEffect, useRef, useState } from "react";
import type {
  AmbassadorApplicationDTO,
  AmbassadorCommissionDTO,
  AmbassadorPayoutDTO,
  AmbassadorProspectDTO,
} from "@/services/api/contracts";
import { ambassadorsApi, type AmbassadorStatsDTO } from "@/services/api/endpoints/ambassadors";

export type AdminSubTab = "applications" | "ambassadors" | "prospects" | "payouts";

/** Lectures permises à la session (espace « Équipe ») : seules celles-ci sont demandées au serveur. */
export interface AmbassadorAdminReads {
  applications: boolean;
  prospects: boolean;
  commissions: boolean;
  payouts: boolean;
}

/** Données de supervision du réseau (candidatures, ambassadeurs, prospects, commissions, retraits). */
export const useAmbassadorAdmin = (can: AmbassadorAdminReads) => {
  const [adminSubTab, setAdminSubTab] = useState<AdminSubTab>("applications");
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [applications, setApplications] = useState<AmbassadorApplicationDTO[]>([]);
  const [prospects, setProspects] = useState<AmbassadorProspectDTO[]>([]);
  const [commissions, setCommissions] = useState<AmbassadorCommissionDTO[]>([]);
  const [payouts, setPayouts] = useState<AmbassadorPayoutDTO[]>([]);
  const [stats, setStats] = useState<AmbassadorStatsDTO | null>(null);
  const fetchSequence = useRef(0);

  const fetchAllData = useCallback(async () => {
    const sequence = ++fetchSequence.current;
    setIsLoading(true);
    const [a, p, c, o, s] = await Promise.all([
      can.applications ? ambassadorsApi.applications() : null,
      can.prospects ? ambassadorsApi.allProspects() : null,
      can.commissions ? ambassadorsApi.allCommissions() : null,
      can.payouts ? ambassadorsApi.allPayouts() : null,
      can.commissions ? ambassadorsApi.stats() : null,
    ]);
    if (sequence !== fetchSequence.current) return;
    if (a?.ok) setApplications(a.data?.applications ?? []);
    if (p?.ok) setProspects(p.data?.prospects ?? []);
    if (c?.ok) setCommissions(c.data?.commissions ?? []);
    if (o?.ok) setPayouts(o.data?.payouts ?? []);
    if (s?.ok) setStats(s.data?.stats ?? null);
    const failed = [a, p, c, o, s].find((r) => r && !r.ok);
    setLoadError(failed ? failed.error || "Une partie des données du réseau n'a pas pu être chargée." : null);
    setIsLoading(false);
  }, [can.applications, can.prospects, can.commissions, can.payouts]);

  const removeApplication = useCallback((id: string) => {
    setApplications((current) => current.filter((application) => application.id !== id));
  }, []);

  useEffect(() => {
    void fetchAllData();
  }, [fetchAllData]);

  return {
    adminSubTab,
    setAdminSubTab,
    isLoading,
    loadError,
    fetchAllData,
    removeApplication,
    applications,
    prospects,
    commissions,
    payouts,
    stats,
  };
};
