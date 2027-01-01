import React, { useCallback, useEffect, useState } from "react";
import { Check, ExternalLink, X } from "lucide-react";
import type { IntelligenceDailyCandidateDTO } from "@/services/api/contract/domains/intelligence";
import { intelligenceApi } from "@/services/api/endpoints/intelligence";
import { Badge, Button, Card, CardHeader, Notice } from "@/shared/ui";
import { importProspectCandidate } from "./importProspectCandidate";

interface Props {
  onImported: () => void;
}

const formatDate = (value: string) =>
  new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));

export const ProspectDailyCandidatesPanel: React.FC<Props> = ({ onImported }) => {
  const [candidates, setCandidates] = useState<IntelligenceDailyCandidateDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    const result = await intelligenceApi.dailyCandidates();
    if (!result.ok || !result.data) {
      setError(result.error ?? "La file des candidats quotidiens n'a pas pu être chargée.");
    } else {
      setCandidates(result.data.candidates);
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
      {loading ? (
        <p className="text-sm text-ink-600">Chargement des suggestions…</p>
      ) : candidates.length ? (
        <ul className="space-y-3">
          {candidates.map((entry) => (
            <li key={entry.id} className="rounded-lg border border-ink-100 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-navy-900">{entry.candidate.name}</h3>
                  <p className="text-sm text-ink-600">
                    {entry.candidate.category} · {entry.candidate.city}
                  </p>
                </div>
                <Badge tone={entry.generatedBy === "CLAUDE" ? "info" : "neutral"}>
                  {entry.generatedBy === "CLAUDE" ? "Angle rédigé avec Claude" : "Règles locales"}
                </Badge>
              </div>
              <p className="mt-2 text-xs text-ink-500">
                Généré le {formatDate(entry.generatedAt)} · Données à vérifier avant toute prise de contact.
              </p>
              <div className="mt-3 space-y-2 text-sm text-ink-700">
                <p>
                  <span className="font-medium">Angle proposé :</span> {entry.strategy.angle}
                </p>
                <p>
                  <span className="font-medium">Pourquoi :</span> {entry.strategy.rationale}
                </p>
                <p>
                  <span className="font-medium">Question à valider :</span> {entry.strategy.question}
                </p>
                <p>
                  <span className="font-medium">Ouverture indicative :</span> {entry.strategy.ouverture}
                </p>
              </div>
              <a
                href={entry.candidate.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex items-center gap-1 break-all text-sm text-navy-800 underline"
              >
                Source : {entry.candidate.sourceName}
                <ExternalLink className="h-3.5 w-3.5 shrink-0" />
              </a>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button
                  size="sm"
                  icon={<Check className="h-4 w-4" />}
                  loading={pendingId === entry.id}
                  disabled={pendingId !== null}
                  onClick={() => void importCandidate(entry)}
                >
                  Ajouter au CRM
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  icon={<X className="h-4 w-4" />}
                  loading={pendingId === entry.id}
                  disabled={pendingId !== null}
                  onClick={() => void dismiss(entry)}
                >
                  Écarter
                </Button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-ink-600">
          Aucune suggestion en attente. La prochaine génération est prévue selon le calendrier affiché ci-dessus.
        </p>
      )}
    </Card>
  );
};
