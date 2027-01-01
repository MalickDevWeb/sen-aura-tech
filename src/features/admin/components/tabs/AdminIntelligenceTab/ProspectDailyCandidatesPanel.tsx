import React, { useCallback, useEffect, useState } from "react";
import type {
  IntelligenceDailyCandidateDTO,
  IntelligenceOutcomeAnalyticsDTO,
} from "@/services/api/contract/domains/intelligence";
import { intelligenceApi } from "@/services/api/endpoints/intelligence";
import { Card, CardHeader, Notice } from "@/shared/ui";
import { importProspectCandidate } from "./importProspectCandidate";
import { ProspectDailyCandidateItem } from "./ProspectDailyCandidateItem";

interface Props {
  onImported: () => void;
}

export const ProspectDailyCandidatesPanel: React.FC<Props> = ({ onImported }) => {
  const [candidates, setCandidates] = useState<IntelligenceDailyCandidateDTO[]>([]);
  const [outcomeAnalytics, setOutcomeAnalytics] = useState<IntelligenceOutcomeAnalyticsDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [analyticsError, setAnalyticsError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    const [result, analyticsResult] = await Promise.all([
      intelligenceApi.dailyCandidates(),
      intelligenceApi.outcomeAnalytics(),
    ]);
    if (!result.ok || !result.data) {
      setError(result.error ?? "La file des candidats quotidiens n'a pas pu être chargée.");
    } else {
      setCandidates(result.data.candidates);
    }
    if (!analyticsResult.ok || !analyticsResult.data) {
      setAnalyticsError(analyticsResult.error ?? "L'historique CRM n'a pas pu être chargé.");
    } else {
      setOutcomeAnalytics(analyticsResult.data.analytics);
      setAnalyticsError(null);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const dismiss = async (candidate: IntelligenceDailyCandidateDTO) => {
    setPendingId(candidate.id);
    setError(null);
    setNotice(null);
    const result = await intelligenceApi.dismissDailyCandidate(candidate.id);
    setPendingId(null);
    if (!result.ok || !result.data) {
      setError(result.error ?? `La suggestion « ${candidate.candidate.name} » n'a pas pu être écartée.`);
      return;
    }
    setCandidates((current) => current.filter((entry) => entry.id !== candidate.id));
    setNotice(`La suggestion « ${candidate.candidate.name} » a été écartée.`);
  };

  const importCandidate = async (dailyCandidate: IntelligenceDailyCandidateDTO) => {
    setPendingId(dailyCandidate.id);
    setError(null);
    setNotice(null);
    const imported = await importProspectCandidate(dailyCandidate.candidate, dailyCandidate.generatedAt);
    if (!imported.sourceSaved) {
      setPendingId(null);
      setError(imported.error ?? "Le prospect et sa source n'ont pas pu être enregistrés.");
      return;
    }

    const statusResult = await intelligenceApi.markDailyCandidateImported(dailyCandidate.id);
    setPendingId(null);
    if (!statusResult.ok || !statusResult.data) {
      setError(
        `Le prospect est enregistré dans le CRM, mais la suggestion reste à valider dans la file. Réessayez : ${
          statusResult.error ?? "statut non mis à jour."
        }`,
      );
      onImported();
      return;
    }
    setCandidates((current) => current.filter((entry) => entry.id !== dailyCandidate.id));
    setNotice(`« ${dailyCandidate.candidate.name} » a été ajouté au CRM avec sa source publique.`);
    onImported();
  };

  return (
    <Card padding="lg" className="mb-5">
      <CardHeader title={`Candidats quotidiens à valider (${candidates.length})`} />
      <p className="mb-4 text-sm text-ink-600">
        Suggestions créées le lundi, mercredi, jeudi et samedi à 08:00 (heure de Dakar), à partir de sources publiques
        sans abonnement. L’API Claude peut entraîner des frais si la clé serveur est configurée; sinon, des règles
        locales gratuites sont utilisées. Les propositions ne sont pas des besoins établis et aucun message n’est envoyé
        automatiquement.
      </p>
      {notice && (
        <Notice tone="success" className="mb-4">
          {notice}
        </Notice>
      )}
      {error && (
        <Notice tone="error" className="mb-4">
          {error}
        </Notice>
      )}
      {analyticsError && (
        <Notice tone="error" className="mb-4">
          Les candidats restent consultables, mais le benchmark historique est indisponible : {analyticsError}
        </Notice>
      )}
      {loading ? (
        <p className="text-sm text-ink-600">Chargement des suggestions…</p>
      ) : candidates.length ? (
        <ul className="space-y-3">
          {candidates.map((entry) => {
            return (
              <ProspectDailyCandidateItem
                key={entry.id}
                candidate={entry}
                outcomeAnalytics={outcomeAnalytics}
                pending={pendingId === entry.id}
                disabled={pendingId !== null}
                onImport={() => void importCandidate(entry)}
                onDismiss={() => void dismiss(entry)}
              />
            );
          })}
        </ul>
      ) : (
        <p className="text-sm text-ink-600">
          Aucune suggestion en attente. La prochaine génération est prévue selon le calendrier affiché ci-dessus.
        </p>
      )}
    </Card>
  );
};
