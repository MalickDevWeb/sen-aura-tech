import { z } from "@/shared/validation";
import type { EndpointSpec } from "../endpoints";

export const INTELLIGENCE_DISCOVERY_CITIES = [
  "Dakar",
  "Pikine",
  "Guédiawaye",
  "Rufisque",
  "Keur Massar",
  "Thiès",
  "Mbour",
  "Saint-Louis",
  "Kaolack",
  "Ziguinchor",
  "Touba",
] as const;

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
];
