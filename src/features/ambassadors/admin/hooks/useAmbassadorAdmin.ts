import { useCallback, useEffect, useState } from "react";
import type {
  AmbassadorApplicationDTO,
  AmbassadorCommissionDTO,
  AmbassadorPayoutDTO,
  AmbassadorProspectDTO,
} from "@/services/api/contracts";
import { ambassadorsApi, type AmbassadorStatsDTO } from "@/services/api/endpoints/ambassadors";

export type AdminSubTab = "applications" | "ambassadors" | "prospects" | "payouts";

/** Données de supervision du réseau (candidatures, ambassadeurs, prospects, commissions, retraits). */
export const useAmbassadorAdmin = () => {
  const [adminSubTab, setAdminSubTab] = useState<AdminSubTab>("applications");
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [applications, setApplications] = useState<AmbassadorApplicationDTO[]>([]);
  const [prospects, setProspects] = useState<AmbassadorProspectDTO[]>([]);
  const [commissions, setCommissions] = useState<AmbassadorCommissionDTO[]>([]);
  const [payouts, setPayouts] = useState<AmbassadorPayoutDTO[]>([]);
  const [stats, setStats] = useState<AmbassadorStatsDTO | null>(null);

  const fetchAllData = useCallback(async () => {
    setIsLoading(true);
    const [a, p, c, o, s] = await Promise.all([
      ambassadorsApi.applications(),
      ambassadorsApi.allProspects(),
      ambassadorsApi.allCommissions(),
      ambassadorsApi.allPayouts(),
      ambassadorsApi.stats(),
    ]);
    if (a.ok) setApplications(a.data?.applications ?? []);
    if (p.ok) setProspects(p.data?.prospects ?? []);
    if (c.ok) setCommissions(c.data?.commissions ?? []);
    if (o.ok) setPayouts(o.data?.payouts ?? []);
    if (s.ok) setStats(s.data?.stats ?? null);
    const failed = [a, p, c, o, s].find((r) => !r.ok);
    setLoadError(failed ? failed.error || "Une partie des données du réseau n'a pas pu être chargée." : null);
    setIsLoading(false);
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
    applications,
    prospects,
    commissions,
    payouts,
    stats,
  };
};
