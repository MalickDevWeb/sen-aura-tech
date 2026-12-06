/**
 * Erreurs du site pour l'onglet « Erreurs » (GET /api/v1/plateforme/admin/erreurs) : relues à chaque changement de
 * période et sur « Actualiser ». Une réponse arrivée après une demande plus récente est ignorée (changement de
 * période rapide). `data` reste affiché pendant une actualisation.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { siteErrorsApi } from "@/services/api/endpoints/site-errors";
import type { SiteErrorPeriod, SiteErrorsDTO } from "@/services/api/contract/domains/admin";

export function useSiteErrors(period: SiteErrorPeriod) {
  const [data, setData] = useState<SiteErrorsDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const latest = useRef(0);

  const reload = useCallback(async () => {
    const call = ++latest.current;
    setLoading(true);
    const res = await siteErrorsApi.list(period);
    if (call !== latest.current) return;
    if (res.ok && res.data) {
      setData(res.data);
      setError(null);
    } else setError(res.error || "Les erreurs du site sont indisponibles pour le moment.");
    setLoading(false);
  }, [period]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { data, loading, error, reload };
}
