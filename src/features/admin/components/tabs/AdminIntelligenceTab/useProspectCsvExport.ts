import { useCallback, useState } from "react";
import type { IntelligenceProspectQuery } from "@/services/api/contract/domains/intelligence";
import { intelligenceApi } from "@/services/api/endpoints/intelligence";
import type { ProspectFiltersValue } from "./ProspectFilters";
import { downloadProspectsCsv } from "./prospects-csv";

const EXPORT_PAGE_SIZE = 100;

export const useProspectCsvExport = (filters: ProspectFiltersValue) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const exportCsv = useCallback(async () => {
    setLoading(true);
    setError(null);
    setSuccess(null);
    try {
      const query: Omit<IntelligenceProspectQuery, "page" | "limit"> = {
        search: filters.search.trim() || undefined,
        city: filters.city.trim() || undefined,
        status: filters.status || undefined,
      };
      const firstResult = await intelligenceApi.list({ ...query, page: 1, limit: EXPORT_PAGE_SIZE });
      if (!firstResult.ok || !firstResult.data) {
        setError(firstResult.error ?? "L'export des prospects a échoué.");
        return;
      }

      const expectedTotal = firstResult.data.total;
      const prospects = [...firstResult.data.prospects];
      const seenIds = new Set(prospects.map((prospect) => prospect.id));
      const pageCount = Math.ceil(expectedTotal / EXPORT_PAGE_SIZE);

      for (let page = 2; page <= pageCount; page += 1) {
        const result = await intelligenceApi.list({ ...query, page, limit: EXPORT_PAGE_SIZE });
        if (!result.ok || !result.data) {
          setError(result.error ?? "L'export des prospects a échoué.");
          return;
        }
        if (result.data.total !== expectedTotal || result.data.prospects.some((prospect) => seenIds.has(prospect.id))) {
          setError("La liste a changé pendant l'export. Actualisez-la puis réessayez.");
          return;
        }
        result.data.prospects.forEach((prospect) => seenIds.add(prospect.id));
        prospects.push(...result.data.prospects);
      }

      if (prospects.length !== expectedTotal) {
        setError("L'export est incomplet. Actualisez la liste puis réessayez.");
        return;
      }
      downloadProspectsCsv(prospects);
      setSuccess(
        `${prospects.length} prospect${prospects.length > 1 ? "s" : ""} exporté${prospects.length > 1 ? "s" : ""}.`,
      );
    } finally {
      setLoading(false);
    }
  }, [filters]);

  return { exportCsv, loading, error, success };
};
