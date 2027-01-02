import { useState } from "react";
import type { ProspectStatus } from "@/domains/intelligence";
import type { ProspectFiltersValue } from "./ProspectFilters";

const EMPTY_FILTERS: ProspectFiltersValue = { search: "", city: "", status: "", overdue: false };

export const useProspectFilters = () => {
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState(EMPTY_FILTERS);
  const [page, setPage] = useState(1);

  const applyFilters = () => {
    setPage(1);
    setAppliedFilters(filters);
  };
  const clearFilters = () => {
    setFilters(EMPTY_FILTERS);
    setAppliedFilters(EMPTY_FILTERS);
    setPage(1);
  };
  const showOverdueActions = () => {
    const overdueFilters = { ...EMPTY_FILTERS, overdue: true };
    setFilters(overdueFilters);
    setAppliedFilters(overdueFilters);
    setPage(1);
  };
  const showStatus = (status: ProspectStatus) => {
    const statusFilters = { ...EMPTY_FILTERS, status };
    setFilters(statusFilters);
    setAppliedFilters(statusFilters);
    setPage(1);
  };
  const showPipeline = () => {
    setFilters(EMPTY_FILTERS);
    setAppliedFilters(EMPTY_FILTERS);
    setPage(1);
  };
  const hasFilters = Boolean(
    appliedFilters.search.trim() || appliedFilters.city.trim() || appliedFilters.status || appliedFilters.overdue,
  );

  return {
    filters,
    setFilters,
    appliedFilters,
    page,
    setPage,
    applyFilters,
    clearFilters,
    showOverdueActions,
    showStatus,
    showPipeline,
    hasFilters,
  };
};
