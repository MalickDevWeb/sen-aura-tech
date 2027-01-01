import { useCallback, useEffect, useRef, useState } from "react";
import type { IntelligenceProspectActivityDTO } from "@/services/api/contract/domains/intelligence";
import { intelligenceApi } from "@/services/api/endpoints/intelligence";

export const useProspectActivities = (prospectId: string) => {
  const [activities, setActivities] = useState<IntelligenceProspectActivityDTO[]>([]);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);

  const reload = useCallback(async () => {
    const currentRequest = ++requestId.current;
    const result = await intelligenceApi.activities(prospectId);
    if (currentRequest !== requestId.current) return;
    if (!result.ok || !result.data) {
      setError(result.error ?? "Le journal des activités n'a pas pu être chargé.");
      return;
    }
    setError(null);
    setActivities(result.data.activities);
  }, [prospectId]);

  useEffect(() => {
    setActivities([]);
    setError(null);
    void reload();
    return () => {
      requestId.current += 1;
    };
  }, [reload]);

  return { activities, error, reload };
};
