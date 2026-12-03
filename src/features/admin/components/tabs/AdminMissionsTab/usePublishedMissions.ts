/**
 * Données de la carte « Missions des prestataires » (admin) : missions (GET /api/pro/missions, toutes pour l'admin),
 * devis acceptés (point de départ possible d'une mission) et fiches prestataires (destinataire facultatif).
 */
import { useCallback, useEffect, useState } from "react";
import type { ProfessionalDTO } from "@/services/api/contracts";
import type { ProMissionDTO } from "@/services/api/contract/domains/workspace";
import type { QuoteDTO } from "@/services/api/contract/domains/quotes";
import type { MissionPublishData } from "@/services/api/contract/domains/prestations-v1";
import { providerApi } from "@/services/api/endpoints/provider";
import { quotesApi } from "@/services/api/endpoints/quotes";
import { catalogApi } from "@/services/api/endpoints/catalog";
import { fieldErrorsOf } from "@/services/api/endpoints/admin";
import type { AdminSubmitResult } from "../../AdminFormDialog";

export function usePublishedMissions() {
  const [missions, setMissions] = useState<ProMissionDTO[]>([]);
  const [quotes, setQuotes] = useState<QuoteDTO[]>([]);
  const [providers, setProviders] = useState<ProfessionalDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    const [m, q, p] = await Promise.all([providerApi.missions(), quotesApi.list("VALIDE"), catalogApi.listProviders()]);
    if (m.ok && m.data) {
      setMissions(m.data.missions);
      setError(null);
    } else setError(m.error || "Missions indisponibles.");
    if (q.ok && q.data) setQuotes(q.data.quotes);
    if (p.ok && p.data) setProviders(p.data.providers);
    setLoading(false);
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  /** Envoi du formulaire : la mission publiée s'ajoute en tête de liste. */
  const publish = useCallback(async (data: MissionPublishData): Promise<AdminSubmitResult> => {
    const res = await providerApi.publishMission(data);
    if (!res.ok || !res.data?.mission)
      return { error: `Mission non publiée : ${res.error}`, fieldErrors: fieldErrorsOf(res) };
    const created = res.data.mission;
    setMissions((list) => [created, ...list.filter((x) => x.id !== created.id)]);
  }, []);

  return { missions, quotes, providers, loading, error, reload, publish };
}
