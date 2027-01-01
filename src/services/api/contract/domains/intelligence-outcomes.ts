import type { EndpointSpec } from "../endpoints";

export interface IntelligenceOutcomeMetricDTO {
  sector?: string;
  city?: string;
  wins: number;
  losses: number;
  sampleSize: number;
  observedWinRatePercent?: number;
  confidenceInterval95?: {
    lowerPercent: number;
    upperPercent: number;
  };
}

export interface IntelligenceOutcomeAnalyticsDTO {
  overall: IntelligenceOutcomeMetricDTO;
  bySector: IntelligenceOutcomeMetricDTO[];
  bySectorCity: IntelligenceOutcomeMetricDTO[];
}

export const INTELLIGENCE_OUTCOME_ENDPOINTS: EndpointSpec[] = [
  {
    id: "intelligence.analytics.outcomes",
    method: "GET",
    path: "/api/v1/intelligence/analytics/outcomes",
    auth: ["ADMIN"],
    permission: { resource: "intelligence.prospects", action: "lire" },
    response:
      "{ analytics: IntelligenceOutcomeAnalyticsDTO } — résultats GAGNE/PERDU agrégés par secteur et ville, avec intervalle d'incertitude à 95 %",
    errors: [
      { status: 401, when: "Pas de session valide" },
      { status: 403, when: "Rôle autre qu'ADMIN, ou session « Voir comme »" },
    ],
    status: "done",
    owner: "f-admin",
  },
];
