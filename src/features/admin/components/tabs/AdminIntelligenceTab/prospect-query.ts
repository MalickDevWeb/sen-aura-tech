import type { IntelligenceProspectQuery } from "@/services/api/contract/domains/intelligence";
import type { ProspectFiltersValue } from "./ProspectFilters";

export const buildProspectQuery = (filters: ProspectFiltersValue, page = 1, limit = 20): IntelligenceProspectQuery => ({
  page,
  limit,
  search: filters.search.trim() || undefined,
  city: filters.city.trim() || undefined,
  status: filters.status || undefined,
  ...(filters.overdue ? { overdue: true } : {}),
});
