import React, { useEffect, useState } from "react";
import { findProspectOutcomeBenchmark } from "@/domains/intelligence";
import type { IntelligenceOutcomeAnalyticsDTO } from "@/services/api/contract/domains/intelligence";
import { intelligenceApi } from "@/services/api/endpoints/intelligence";
import { Notice } from "@/shared/ui";

interface Props {
  sector?: string;
  city?: string;
}

const scopeLabel = (scope: "SECTOR_CITY" | "SECTOR" | "OVERALL", sector?: string, city?: string) => {
  if (scope === "SECTOR_CITY") return `secteur ${sector}, ville ${city}`;
  if (scope === "SECTOR") return `secteur ${sector}, toutes villes`;
  return "ensemble du CRM, faute de segment comparable";
};

export const ProspectOutcomeBenchmark: React.FC<Props> = ({ sector, city }) => {
  const [analytics, setAnalytics] = useState<IntelligenceOutcomeAnalyticsDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void intelligenceApi.outcomeAnalytics().then((result) => {
      if (!active) return;
      if (!result.ok || !result.data) {
        setError(result.error ?? "L'historique commercial n'a pas pu être chargé.");
      } else {
        setAnalytics(result.data.analytics);
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <p className="text-sm text-ink-600">Chargement des résultats CRM comparables…</p>;
  if (error) {
    return <Notice tone="error">Impossible de comparer avec l’historique CRM : {error}</Notice>;
  }
  if (!analytics) return null;

  const benchmark = findProspectOutcomeBenchmark(analytics, sector, city);
  if (!benchmark) {
    return (
      <p className="text-sm text-ink-600">Aucun prospect gagné ou perdu : aucun taux historique n’est calculable.</p>
    );
  }

  const { metric, scope } = benchmark;
  const limitedSample = metric.sampleSize < 30;
  return (
    <section
      className="rounded-lg border border-ink-100 p-3"
      aria-label="Résultats commerciaux historiques comparables"
    >
      <h3 className="font-semibold text-navy-900">Historique CRM comparable</h3>
      <p className="mt-1 text-sm text-ink-700">
        {scopeLabel(scope, metric.sector, metric.city)} : {metric.wins} gagné(s), {metric.losses} perdu(s), soit{" "}
        {metric.observedWinRatePercent ?? 0}% de résultats gagnés sur {metric.sampleSize} dossier(s) clôturé(s).
      </p>
      {metric.confidenceInterval95 && (
        <p className="mt-1 text-xs text-ink-600">
          Intervalle de Wilson à 95 % : {metric.confidenceInterval95.lowerPercent}–
          {metric.confidenceInterval95.upperPercent}
          %.
        </p>
      )}
      <p className="mt-1 text-xs text-ink-500">
        {limitedSample
          ? "Échantillon faible (<30) : ce résultat est très incertain."
          : "Échantillon plus informatif, mais il décrit le groupe et ne prédit pas le résultat de ce prospect."}{" "}
        Calcul basé uniquement sur les statuts CRM GAGNE/PERDU; ce n’est ni une probabilité individuelle ni une
        garantie.
      </p>
    </section>
  );
};
