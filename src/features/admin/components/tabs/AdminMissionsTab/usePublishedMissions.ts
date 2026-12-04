/**
 * Données de la carte « Missions des prestataires » (admin) : missions (GET /api/pro/missions, toutes pour l'admin),
 * devis acceptés (point de départ possible d'une mission) et fiches prestataires (destinataire facultatif).
 */
import { useCallback, useEffect, useState } from "react";
import type { ProfessionalDTO } from "@/services/api/contracts";

import type { QuoteDTO } from "@/services/api/contract/domains/quotes";
import type { MissionDTO, MissionPublishData } from "@/services/api/contract/domains/prestations-v1";
import { providerApi } from "@/services/api/endpoints/provider";
import { quotesApi } from "@/services/api/endpoints/quotes";
import { catalogApi } from "@/services/api/endpoints/catalog";
import { fieldErrorsOf } from "@/services/api/endpoints/admin";
import type { AdminSubmitResult } from "../../AdminFormDialog";

export type MissionStopKind = "cancel" | "interrupt";

export function usePublishedMissions() {
  const [missions, setMissions] = useState<MissionDTO[]>([]);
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
  const publish = useCallback(
    async (data: MissionPublishData): Promise<AdminSubmitResult> => {
      const res = await providerApi.publishMission(data);
      if (!res.ok || !res.data?.mission) {
        // 409 : devis annulé entre-temps → la liste des devis acceptés est rechargée.
        if (res.status === 409) void reload();
        return { error: `Mission non publiée : ${res.error}`, fieldErrors: fieldErrorsOf(res) };
      }
      const created = res.data.mission;
      setMissions((list) => [created, ...list.filter((x) => x.id !== created.id)]);
    },
    [reload],
  );

  /**
   * Arrêt (motif obligatoire) : annulation d'une mission pas encore partie, ou interruption d'une mission partie.
   * Renvoie le message d'erreur du serveur, ou rien si la mission est arrêtée (409 : liste rechargée).
   */
  const stop = useCallback(
    async (missionId: string, reason: string, kind: MissionStopKind): Promise<string | void> => {
      const call = kind === "interrupt" ? providerApi.interruptMission : providerApi.cancelMission;
      const res = await call(missionId, { reason });
      if (!res.ok || !res.data?.mission) {
        if (res.status === 409) void reload();
        return res.error || "La mission n'a pas pu être arrêtée.";
      }
      const updated = res.data.mission;
      setMissions((list) => list.map((x) => (x.id === updated.id ? updated : x)));
    },
    [reload],
  );

  return { missions, quotes, providers, loading, error, reload, publish, stop };
}
