import { useCallback, useEffect, useRef, useState } from "react";
import type { IntelligenceProspectStatisticsDTO } from "@/services/api/contract/domains/intelligence";
import { intelligenceApi } from "@/services/api/endpoints/intelligence";

export const useProspectPipelineStatistics = (refreshKey: number) => {
  const requestId = useRef(0);
  const [statistics, setStatistics] = useState<IntelligenceProspectStatisticsDTO | null>(null);
  const [overdueCount, setOverdueCount] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [overdueError, setOverdueError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    const currentRequest = ++requestId.current;
    setLoading(true);
    setError(null);
    setOverdueError(null);
    const [result, overdueResult] = await Promise.all([
      intelligenceApi.statistics(),
      intelligenceApi.list({ overdue: true, page: 1, limit: 1 }),
    ]);
    if (currentRequest !== requestId.current) return;
    if (!result.ok || !result.data) {
      setError(result.error ?? "Les indicateurs du pipeline n'ont pas pu être chargés.");
    } else {
      setStatistics(result.data.statistics);
    }
    if (!overdueResult.ok || !overdueResult.data) {
      setOverdueError(overdueResult.error ?? "Le nombre d'actions en retard n'a pas pu être chargé.");
    } else {
      setOverdueCount(overdueResult.data.total);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void reload();
    return () => {
      requestId.current += 1;
    };
  }, [reload, refreshKey]);

  return { statistics, overdueCount, loading, error, overdueError, reload };
};
