import type { EndpointSpec } from "../endpoints";
import { INTELLIGENCE_DISCOVERY_ENDPOINTS } from "./intelligence-discovery";
import type {
  IntelligenceProspectActivityDTO,
  IntelligenceProspectAnalysisDTO,
  IntelligenceProspectDTO,
} from "./intelligence";

const OWNER = "f-admin" as const;
const E401 = { status: 401, when: "Pas de session valide" };
const E403 = { status: 403, when: "Rôle autre qu'ADMIN, ou session « Voir comme »" };
const E404_PROSPECT = { status: 404, when: "Prospect introuvable." };

const spec = (endpoint: Omit<EndpointSpec, "status" | "owner">): EndpointSpec => ({
  ...endpoint,
  status: "done",
  owner: OWNER,
});

export const INTELLIGENCE_ENDPOINTS: EndpointSpec[] = [
  ...INTELLIGENCE_DISCOVERY_ENDPOINTS,
  {
    id: "intelligence.prospects.status",
    method: "PATCH",
    path: "/api/v1/intelligence/prospects/:id/status",
    auth: ["ADMIN"],
    permission: { resource: "intelligence.prospects", action: "modifier" },
    request: "{ status: ProspectStatus }",
    response: "{ prospect: IntelligenceProspectDTO }",
    errors: [
      { status: 400, when: "Cette transition de statut n'est pas autorisée." },
      E401,
      E403,
      { status: 404, when: "Prospect introuvable." },
    ],
    status: "done",
    owner: OWNER,
  },
  {
    id: "intelligence.prospects.nextAction",
    method: "PATCH",
    path: "/api/v1/intelligence/prospects/:id/next-action",
    auth: ["ADMIN"],
    permission: { resource: "intelligence.prospects", action: "modifier" },
    request: "{ nextAction: string, nextActionAt?: date-time }",
    response: "{ prospect: IntelligenceProspectDTO }",
    errors: [
      { status: 400, when: "La prochaine action est invalide." },
      E401,
      E403,
      { status: 404, when: "Prospect introuvable." },
    ],
    status: "done",
    owner: OWNER,
  },
  {
    id: "intelligence.activities.list",
    method: "GET",
    path: "/api/v1/intelligence/prospects/:id/activities",
    auth: ["ADMIN"],
    permission: { resource: "intelligence.prospects", action: "lire" },
    response: "{ activities: IntelligenceProspectActivityDTO[] }",
    errors: [E401, E403, { status: 404, when: "Prospect introuvable." }],
    status: "done",
    owner: OWNER,
  },
  {
    id: "intelligence.activities.create",
    method: "POST",
    path: "/api/v1/intelligence/prospects/:id/activities",
    auth: ["ADMIN"],
    permission: { resource: "intelligence.prospects", action: "creer" },
    request: "{ type: CALL | EMAIL | MEETING | NOTE | QUOTE | PAYMENT, title: string, detail?: string }",
    response: "{ activity: IntelligenceProspectActivityDTO }",
    errors: [
      { status: 400, when: "Type ou contenu d'activité invalide." },
      E401,
      E403,
      { status: 404, when: "Prospect introuvable." },
    ],
    status: "done",
    owner: OWNER,
  },
  {
    id: "intelligence.analyses.list",
    method: "GET",
    path: "/api/v1/intelligence/prospects/:id/analyses",
    auth: ["ADMIN"],
    permission: { resource: "intelligence.prospects", action: "lire" },
    response: "{ analyses: IntelligenceProspectAnalysisDTO[] }",
    errors: [E401, E403, { status: 404, when: "Prospect introuvable." }],
    status: "done",
    owner: OWNER,
  },
  {
    id: "intelligence.analyses.generate",
    method: "POST",
    path: "/api/v1/intelligence/prospects/:id/analyses",
    auth: ["ADMIN"],
    permission: { resource: "intelligence.prospects", action: "creer" },
    response: "{ analysis: IntelligenceProspectAnalysisDTO } — hypothèses à faire valider",
    errors: [E401, E403, { status: 404, when: "Prospect introuvable." }],
    status: "done",
    owner: OWNER,
  },
  spec({
    id: "intelligence.prospects.list",
    method: "GET",
    path: "/api/v1/intelligence/prospects",
    auth: ["ADMIN"],
    request:
      "?status?= ProspectStatus & sector?=≤ 200 & city?=≤ 80 & search?=≤ 200 & page?=≥ 1 & limit?=1–100 (défaut 20)",
    response: "{ prospects: IntelligenceProspectDTO[], total: number } — total avant pagination",
    errors: [E401, E403, { status: 400, when: "Un filtre ou la pagination est invalide." }],
  }),
  spec({
    id: "intelligence.prospects.create",
    method: "POST",
    path: "/api/v1/intelligence/prospects",
    auth: ["ADMIN"],
    request:
      "intelligenceProspectCreateSchema { name, sector?, city?, address?, websiteUrl?, phone?, nextAction?, nextActionAt?, ownerUserId? }",
    response: "201 { prospect: IntelligenceProspectDTO } — statut NOUVEAU",
    errors: [
      { status: 400, when: "Un champ est invalide." },
      E401,
      E403,
      { status: 409, when: "Ce prospect existe déjà pour cette ville ou ce téléphone." },
    ],
  }),
  spec({
    id: "intelligence.sources.list",
    method: "GET",
    path: "/api/v1/intelligence/prospects/:id/sources",
    auth: ["ADMIN"],
    request: "Identifiant prospect dans le chemin",
    response: "{ sources: IntelligenceSourceDTO[] }",
    errors: [E401, E403, { status: 404, when: "Prospect introuvable." }],
  }),
  spec({
    id: "intelligence.sources.create",
    method: "POST",
    path: "/api/v1/intelligence/prospects/:id/sources",
    auth: ["ADMIN"],
    request: "intelligenceSourceCreateSchema { type, url?, title?, excerpt?, publisher?, publishedAt?, accessedAt }",
    response: "201 { source: IntelligenceSourceDTO }",
    errors: [{ status: 400, when: "La source ou sa date est invalide." }, E401, E403, E404_PROSPECT],
  }),
  spec({
    id: "intelligence.evidences.list",
    method: "GET",
    path: "/api/v1/intelligence/prospects/:id/evidences",
    auth: ["ADMIN"],
    request: "Identifiant prospect dans le chemin",
    response: "{ evidences: IntelligenceEvidenceDTO[] }",
    errors: [E401, E403, { status: 404, when: "Prospect introuvable." }],
  }),
  spec({
    id: "intelligence.evidences.create",
    method: "POST",
    path: "/api/v1/intelligence/prospects/:id/evidences",
    auth: ["ADMIN"],
    request: "intelligenceEvidenceCreateSchema { sourceId, claimType, statement, status, confidence }",
    response: "201 { evidence: IntelligenceEvidenceDTO }",
    errors: [
      { status: 400, when: "La preuve est incohérente ou un fait vérifié n'est pas confirmé." },
      E401,
      E403,
      { status: 404, when: "Prospect ou source introuvable." },
    ],
  }),
];
