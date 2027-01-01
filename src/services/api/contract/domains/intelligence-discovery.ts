import { z } from "@/shared/validation";
import type { EndpointSpec } from "../endpoints";

export const INTELLIGENCE_DISCOVERY_CITIES = [
  "Thiès",
  "Mbour",
  "Tivaouane",
  "Pout",
  "Khombole",
  "Joal-Fadiouth",
] as const;

export const INTELLIGENCE_DISCOVERY_DEPARTMENTS = {
  Thiès: ["Thiès", "Pout", "Khombole"],
  Mbour: ["Mbour", "Joal-Fadiouth"],
  Tivaouane: ["Tivaouane"],
} as const;

export const INTELLIGENCE_DISCOVERY_SCOPE = {
  region: "Thiès",
  appliesTo: "RECHERCHE_MANUELLE",
  label: "Périmètre actif : région de Thiès — recherche manuelle uniquement",
} as const;

export const INTELLIGENCE_DISCOVERY_CATEGORIES = [
  "COMMERCE",
  "RESTAURANT",
  "HOTEL",
  "EDUCATION",
  "BUREAU",
  "CONSTRUCTION",
  "TRANSPORT",
  "LOGISTIQUE",
] as const;

export type IntelligenceDiscoveryCategory = (typeof INTELLIGENCE_DISCOVERY_CATEGORIES)[number];

export interface IntelligenceProspectCandidateDTO {
  id: string;
  name: string;
  category: string;
  city: string;
  address?: string;
  websiteUrl?: string;
  phone?: string;
  sourceUrl: string;
  sourceName?: string;
}

export type IntelligenceDiscoverySourceStatus = "AVAILABLE" | "CONFIGURATION_REQUIRED" | "UNAVAILABLE";

export interface IntelligenceDiscoverySourceDTO {
  sourceName: string;
  status: IntelligenceDiscoverySourceStatus;
  resultCount: number;
}

export interface IntelligenceDiscoveryResultDTO {
  candidates: IntelligenceProspectCandidateDTO[];
  sources: IntelligenceDiscoverySourceDTO[];
  searchedAt: string;
  attribution: string;
}

export interface IntelligenceDailyCandidateDTO {
  id: string;
  candidate: IntelligenceProspectCandidateDTO;
  strategy: {
    angle: string;
    rationale: string;
    question: string;
    ouverture: string;
  };
  generatedBy: "CLAUDE" | "LOCAL";
  generatedAt: string;
  status: "A_VALIDER" | "IMPORTE" | "ECARTE";
}

export const intelligenceDiscoverySearchSchema = z.object({
  city: z.enum(INTELLIGENCE_DISCOVERY_CITIES),
  category: z.enum(INTELLIGENCE_DISCOVERY_CATEGORIES),
  limit: z.number().int().min(1).max(50).default(20),
});
export type IntelligenceDiscoverySearchInput = z.output<typeof intelligenceDiscoverySearchSchema>;

const OWNER = "f-admin" as const;
const E401 = { status: 401, when: "Pas de session valide" };
const E403 = { status: 403, when: "Rôle autre qu'ADMIN, ou session « Voir comme »" };

export const INTELLIGENCE_DISCOVERY_ENDPOINTS: EndpointSpec[] = [
  {
    id: "intelligence.discovery.search",
    method: "POST",
    path: "/api/v1/intelligence/discovery",
    auth: ["ADMIN"],
    permission: { resource: "intelligence.prospects", action: "lire" },
    request: "intelligenceDiscoverySearchSchema { city, category, limit? (1–50, défaut 20) }",
    response:
      "{ candidates, sources, searchedAt, attribution } — date de lancement, résultats publics à vérifier et état explicite des fournisseurs",
    errors: [
      E401,
      E403,
      { status: 400, when: "Ville, catégorie ou limite invalide." },
      { status: 503, when: "Source publique indisponible." },
    ],
    status: "done",
    owner: OWNER,
  },
  {
    id: "intelligence.discovery.dailyCandidates",
    method: "GET",
    path: "/api/v1/intelligence/discovery/daily-candidates",
    auth: ["ADMIN"],
    permission: { resource: "intelligence.prospects", action: "lire" },
    response: "{ candidates: IntelligenceDailyCandidateDTO[] } — suggestions issues de sources publiques et à valider",
    errors: [E401, E403],
    status: "done",
    owner: OWNER,
  },
  {
    id: "intelligence.discovery.dailyCandidates.dismiss",
    method: "PATCH",
    path: "/api/v1/intelligence/discovery/daily-candidates/:id/dismiss",
    auth: ["ADMIN"],
    permission: { resource: "intelligence.prospects", action: "modifier" },
    response: "{ success: true, candidate: IntelligenceDailyCandidateDTO }",
    errors: [E401, E403, { status: 404, when: "Candidat quotidien introuvable." }],
    status: "done",
    owner: OWNER,
  },
  {
    id: "intelligence.discovery.dailyCandidates.imported",
    method: "PATCH",
    path: "/api/v1/intelligence/discovery/daily-candidates/:id/imported",
    auth: ["ADMIN"],
    permission: { resource: "intelligence.prospects", action: "modifier" },
    response: "{ success: true, candidate: IntelligenceDailyCandidateDTO } — après ajout manuel au CRM",
    errors: [E401, E403, { status: 404, when: "Candidat quotidien introuvable." }],
    status: "done",
    owner: OWNER,
  },
];
