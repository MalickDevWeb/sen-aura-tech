import { useCallback, useEffect, useRef, useState } from "react";
import type { IntelligenceProspectStatisticsDTO } from "@/services/api/contract/domains/intelligence";
import { intelligenceApi } from "@/services/api/endpoints/intelligence";

export const useProspectPipelineStatistics = (refreshKey: number) => {
  const requestId = useRef(0);
  const [statistics, setStatistics] = useState<IntelligenceProspectStatisticsDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    const currentRequest = ++requestId.current;
    setLoading(true);
    setError(null);
    const result = await intelligenceApi.statistics();
    if (currentRequest !== requestId.current) return;
    if (!result.ok || !result.data) {
      setError(result.error ?? "Les indicateurs du pipeline n'ont pas pu être chargés.");
    } else {
      setStatistics(result.data.statistics);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void reload();
    return () => {
      requestId.current += 1;
    };
  }, [reload, refreshKey]);

  return { statistics, loading, error, reload };
};
