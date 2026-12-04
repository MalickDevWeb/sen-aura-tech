/** Offres publiées (recrutementApi.publicOffers), filtrées par type côté serveur. */
import { useCallback, useEffect, useState } from "react";
import type { OfferType } from "@/domains/contenu";
import { recrutementApi } from "@/services/api/endpoints/recrutement";
import type { PublicOfferDTO } from "@/services/api/contract/domains/recrutement";

export function usePublicOffers(type: OfferType | "ALL") {
  const [offers, setOffers] = useState<PublicOfferDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    const res = await recrutementApi.publicOffers(type === "ALL" ? undefined : type);
    if (res.ok && res.data) {
      setOffers(res.data.offers);
      setError(null);
    } else setError(res.error || "Offres indisponibles.");
    setLoading(false);
  }, [type]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { offers, loading, error, reload };
}
