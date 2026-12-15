import { useMemo, useState } from "react";
import { useSWRInstant } from "@/shared/hooks/swr-cache";
import { useSiteSearch } from "@/shared/hooks/useSiteSearch";
import { marketplaceService } from "../services/marketplace.service";
import type { ProfessionalDTO } from "@/services/api/contract/types";
import { countByGroup, groupOf, matchesQuery } from "@/shared/components/catalog";
import { categoryGroups, activeCategories, useSystemConfig } from "@/config/system-config";

const tomorrow = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
};

export const useMarketplace = () => {
  const config = useSystemConfig();
  const providerCategories = useMemo(
    () => categoryGroups(activeCategories(config.categories.providers)),
    [config.categories.providers],
  );
  /** "" = tous */
  const [selectedMetier, setSelectedMetier] = useState<string>("");
  const [selectedRegion, setSelectedRegion] = useState<string>("");
  const [minRating, setMinRating] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");
  useSiteSearch("marketplace", setSearchQuery); // recherche de l'en-tête (?q=)
  const [sortBy, setSortBy] = useState<string>("relevance");

  const [bookingProId, setBookingProId] = useState<string | null>(null);
  const [bookingDate, setBookingDate] = useState<string>(tomorrow);
  const [bookingTime, setBookingTime] = useState<string>("10:00");
  const [bookingAddress, setBookingAddress] = useState<string>("");
  const [bookingDescription, setBookingDescription] = useState<string>("");
  const [bookingSuccess, setBookingSuccess] = useState<{ title: string; text: string } | null>(null);

  const { data, isRevalidating, error, retry, settled } = useSWRInstant<ProfessionalDTO[]>(
    "marketplace_pros_list",
    marketplaceService.fetchProviders,
    [],
    { dedupingInterval: 10000 },
  );
  const pros = useMemo(() => (data || []).filter(Boolean), [data]);

  const filteredPros = useMemo(() => {
    const min = Number(minRating) || 0;
    return pros
      .filter((p) => {
        if (selectedMetier && groupOf(p.category, providerCategories) !== selectedMetier) return false;
        if (selectedRegion && p.region !== selectedRegion) return false;
        if (min && (Number(p.rating) || 0) < min) return false;
        return matchesQuery(searchQuery, p.fullName, p.category, p.region, ...(p.skills || []));
      })
      .sort((a, b) => {
        if (sortBy === "rating") return b.rating - a.rating || b.reviewsCount - a.reviewsCount;
        if (sortBy === "price-asc")
          return (a.hourlyRateFCFA ?? Number.MAX_SAFE_INTEGER) - (b.hourlyRateFCFA ?? Number.MAX_SAFE_INTEGER);
        if (sortBy === "jobs") return b.completedJobs - a.completedJobs;
        return Number(b.verified) - Number(a.verified) || b.rating - a.rating;
      });
  }, [pros, providerCategories, selectedMetier, selectedRegion, minRating, searchQuery, sortBy]);

  const allCategoryCounts = useMemo(
    () => countByGroup(pros, (p) => p.category, providerCategories),
    [pros, providerCategories],
  );
  const categories = useMemo(
    () => providerCategories.filter((category) => (allCategoryCounts[category.id] ?? 0) > 0),
    [providerCategories, allCategoryCounts],
  );
  const metierCounts = allCategoryCounts;
  const regionsInData = useMemo(() => Array.from(new Set(pros.map((p) => p.region).filter(Boolean))), [pros]);

  const resetFilters = () => {
    setSelectedMetier("");
    setSelectedRegion("");
    setMinRating("");
    setSearchQuery("");
  };

  const activePro = pros.find((p) => p.id === bookingProId);

  return {
    pros,
    filteredPros,
    loading: (isRevalidating || !settled) && pros.length === 0,
    /** Chargement échoué sans pro affiché : « Connexion lente » + « Réessayer » (pas « aucun pro inscrit »). */
    loadError: pros.length === 0 ? error : null,
    retry,
    metierCounts,
    categories,
    regionsInData,
    filters: {
      selectedMetier,
      setSelectedMetier,
      selectedRegion,
      setSelectedRegion,
      minRating,
      setMinRating,
      searchQuery,
      setSearchQuery,
      sortBy,
      setSortBy,
      resetFilters,
    },
    booking: {
      bookingProId,
      setBookingProId,
      bookingDate,
      setBookingDate,
      bookingTime,
      setBookingTime,
      bookingAddress,
      setBookingAddress,
      bookingDescription,
      setBookingDescription,
      bookingSuccess,
      setBookingSuccess,
      activePro,
    },
  };
};
