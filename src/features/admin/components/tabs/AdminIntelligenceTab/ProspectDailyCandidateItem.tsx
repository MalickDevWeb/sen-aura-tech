import React from "react";
import { Check, ExternalLink, X } from "lucide-react";
import { findProspectOutcomeBenchmark, suggestCommercialProjects } from "@/domains/intelligence";
import type {
  IntelligenceDailyCandidateDTO,
  IntelligenceOutcomeAnalyticsDTO,
} from "@/services/api/contract/domains/intelligence";
import { Badge, Button } from "@/shared/ui";

interface Props {
  candidate: IntelligenceDailyCandidateDTO;
  outcomeAnalytics: IntelligenceOutcomeAnalyticsDTO | null;
  pending: boolean;
  disabled: boolean;
  onImport: () => void;
  onDismiss: () => void;
}

const formatDate = (value: string) =>
  new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));

export const ProspectDailyCandidateItem: React.FC<Props> = ({
  candidate,
  outcomeAnalytics,
  pending,
  disabled,
  onImport,
  onDismiss,
}) => {
  const benchmark = outcomeAnalytics
    ? findProspectOutcomeBenchmark(outcomeAnalytics, candidate.candidate.category, candidate.candidate.city)
    : null;
  const ideas = suggestCommercialProjects(candidate.candidate.category);

  return (
    <li className="rounded-lg border border-ink-100 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold text-navy-900">{candidate.candidate.name}</h3>
          <p className="text-sm text-ink-600">
            {candidate.candidate.category} · {candidate.candidate.city}
          </p>
        </div>
        <Badge tone={candidate.generatedBy === "CLAUDE" ? "info" : "neutral"}>
          {candidate.generatedBy === "CLAUDE" ? "Angle rédigé avec Claude" : "Règles locales"}
        </Badge>
      </div>
      <p className="mt-2 text-xs text-ink-500">
        Généré le {formatDate(candidate.generatedAt)} · Données à vérifier avant toute prise de contact.
      </p>
      <div className="mt-3 space-y-2 text-sm text-ink-700">
        <p>
          <span className="font-medium">Angle proposé :</span> {candidate.strategy.angle}
        </p>
        <p>
          <span className="font-medium">Pourquoi :</span> {candidate.strategy.rationale}
        </p>
        <p>
          <span className="font-medium">Question à valider :</span> {candidate.strategy.question}
        </p>
        <p>
          <span className="font-medium">Ouverture indicative :</span> {candidate.strategy.ouverture}
        </p>
      </div>
      <section className="mt-4 rounded-lg border border-ink-100 p-3">
        <h4 className="font-semibold text-navy-900">Offres SEN AURA à explorer, non confirmées</h4>
        <ul className="mt-2 space-y-2 text-sm text-ink-700">
          {ideas.map((idea) => (
            <li key={idea.service}>
              <p className="font-medium">{idea.service}</p>
              <p>{idea.reasonToExplore}</p>
              <p className="text-xs text-ink-600">À demander : {idea.questionToValidate}</p>
            </li>
          ))}
        </ul>
      </section>
      <section className="mt-3 rounded-lg border border-ink-100 p-3">
        <h4 className="font-semibold text-navy-900">Résultats CRM comparables</h4>
        {benchmark ? (
          <>
            <p className="mt-1 text-sm text-ink-700">
              {benchmark.scope === "SECTOR_CITY"
                ? `Secteur ${benchmark.metric.sector}, ville ${benchmark.metric.city}`
                : benchmark.scope === "SECTOR"
                  ? `Secteur ${benchmark.metric.sector}, toutes villes`
                  : "Ensemble du CRM, faute de segment comparable"}
              : {benchmark.metric.wins} gagné(s), {benchmark.metric.losses} perdu(s); taux observé{" "}
              {benchmark.metric.observedWinRatePercent !== undefined
                ? `${benchmark.metric.observedWinRatePercent}%`
                : "non disponible"}{" "}
              sur {benchmark.metric.sampleSize} dossier(s).
            </p>
            {benchmark.metric.confidenceInterval95 && (
              <p className="mt-1 text-xs text-ink-600">
                Intervalle de Wilson à 95 % : {benchmark.metric.confidenceInterval95.lowerPercent}–
                {benchmark.metric.confidenceInterval95.upperPercent}%.
              </p>
            )}
            <p className="mt-1 text-xs text-ink-500">
              {benchmark.metric.sampleSize < 30
                ? "Échantillon faible : résultat très incertain."
                : "Le résultat décrit le groupe, pas la probabilité de réussite de cette entreprise."}{" "}
              Seuls les statuts GAGNE/PERDU sont comptés; aucun taux ne garantit une vente.
            </p>
          </>
        ) : (
          <p className="mt-1 text-sm text-ink-600">
            Aucun résultat CRM clôturé disponible pour calculer un taux historique.
          </p>
        )}
      </section>
      <a
        href={candidate.candidate.sourceUrl}
        target="_blank"
        rel="noreferrer"
        className="mt-3 inline-flex items-center gap-1 break-all text-sm text-navy-800 underline"
      >
        Source : {candidate.candidate.sourceName}
        <ExternalLink className="h-3.5 w-3.5 shrink-0" />
      </a>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button size="sm" icon={<Check className="h-4 w-4" />} loading={pending} disabled={disabled} onClick={onImport}>
          Ajouter au CRM
        </Button>
        <Button
          size="sm"
          variant="secondary"
          icon={<X className="h-4 w-4" />}
          loading={pending}
          disabled={disabled}
          onClick={onDismiss}
        >
          Écarter
        </Button>
      </div>
    </li>
  );
};
