import type { EndpointSpec } from "../endpoints";

const OWNER = "f-admin" as const;
const E401 = { status: 401, when: "Pas de session valide" };
const E403 = { status: 403, when: "Rôle autre qu'ADMIN, ou session « Voir comme »" };
const E404 = { status: 404, when: "Prospect introuvable." };

export const INTELLIGENCE_MONITORING_ENDPOINTS: EndpointSpec[] = [
  {
    id: "intelligence.monitoring.get",
    method: "GET",
    path: "/api/v1/intelligence/prospects/:id/monitoring",
    auth: ["ADMIN"],
    permission: { resource: "intelligence.prospects", action: "lire" },
    response:
      "{ monitoring: IntelligenceProspectMonitoringDTO | null } — veille quotidienne gratuite, valeurs sans mise à jour automatique",
    errors: [E401, E403, E404],
    status: "done",
    owner: OWNER,
  },
  {
    id: "intelligence.monitoring.review",
    method: "PATCH",
    path: "/api/v1/intelligence/prospects/:id/monitoring/review",
    auth: ["ADMIN"],
    permission: { resource: "intelligence.prospects", action: "modifier" },
    response:
      "{ monitoring: IntelligenceProspectMonitoringDTO } — marque les changements comme consultés sans modifier le prospect",
    errors: [E401, E403, E404],
    status: "done",
    owner: OWNER,
  },
];
