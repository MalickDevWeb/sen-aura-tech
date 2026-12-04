/** Offres (admin) : liste complète (recrutementApi.offers) si le rôle peut la lire, mise à jour locale après action. */
import { useCallback, useEffect, useState } from "react";
import { recrutementApi } from "@/services/api/endpoints/recrutement";
import type { RecruitmentOfferDTO } from "@/services/api/contract/domains/recrutement";

export function useOffers(enabled = true) {
  const [offers, setOffers] = useState<RecruitmentOfferDTO[]>([]);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!enabled) return;
    setLoading(true);
    const res = await recrutementApi.offers();
    if (res.ok && res.data) {
      setOffers(res.data.offers);
      setError(null);
    } else setError(res.error || "Offres indisponibles.");
    setLoading(false);
  }, [enabled]);

  useEffect(() => {
    void reload();
  }, [reload]);

  /** Offre créée (en tête) ou modifiée (remplacée). */
  const upsert = (offer: RecruitmentOfferDTO) =>
    setOffers((list) =>
      list.some((o) => o.id === offer.id) ? list.map((o) => (o.id === offer.id ? offer : o)) : [offer, ...list],
    );

  return { offers, loading, error, reload, upsert };
}
