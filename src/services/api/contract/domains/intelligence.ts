/**
 * Contrat API — prospection commerciale SEN AURA : suivi des prospects et preuves rattachées à leurs sources.
 * L'analyse reste humaine : aucun score ou besoin commercial n'est présenté comme un fait non vérifié.
 */
import type { CommercialEvidence, ProspectStatus, SourceType } from "@/domains/intelligence";
import { phoneSN, shortText, httpsUrl, z } from "@/shared/validation";
import type { EndpointSpec } from "../endpoints";

export const INTELLIGENCE_PROSPECT_STATUSES: readonly ProspectStatus[] = [
  "NOUVEAU",
  "QUALIFIE",
  "CONTACTE",
  "RENDEZ_VOUS",
  "DEVIS",
  "GAGNE",
  "PERDU",
];
export const INTELLIGENCE_SOURCE_TYPES: readonly SourceType[] = [
  "OFFICIAL_SITE",
  "PUBLIC_DIRECTORY",
  "NEWS",
  "SOCIAL_NETWORK",
  "CSV_IMPORT",
  "MANUAL",
  "GOOGLE_PLACES",
  "OTHER",
];
export const INTELLIGENCE_CLAIM_TYPES: readonly CommercialEvidence["claimType"][] = ["FACT", "HYPOTHESIS", "VERIFIED"];
export const INTELLIGENCE_EVIDENCE_STATUSES: readonly CommercialEvidence["status"][] = [
  "A_VERIFIER",
  "VERIFIEE",
  "CONTRADICTOIRE",
];
export const INTELLIGENCE_CONFIDENCE_LEVELS: readonly CommercialEvidence["confidence"][] = ["LOW", "MEDIUM", "HIGH"];

export interface IntelligenceProspectDTO {
  id: string;
  name: string;
  sector?: string;
  city?: string;
  address?: string;
  websiteUrl?: string;
  phone?: string;
  status: ProspectStatus;
  nextAction?: string;
  nextActionAt?: string;
  ownerUserId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface IntelligenceSourceDTO {
  id: string;
  prospectId: string;
  sourceType: SourceType;
  url?: string;
  title?: string;
  excerpt?: string;
  publisher?: string;
  publishedAt?: string;
  accessedAt: string;
}

export interface IntelligenceEvidenceDTO extends CommercialEvidence {
  prospectId: string;
}

const optional = <T extends z.ZodTypeAny>(schema: T) =>
  z.union([z.literal("").transform(() => undefined), schema]).optional();

export const intelligenceProspectCreateSchema = z.object({
  name: shortText("Le nom du prospect", { min: 2, max: 160 }),
  sector: optional(shortText("Le secteur", { min: 1, max: 200, required: false })),
  city: optional(shortText("La ville", { min: 1, max: 80, required: false })),
  address: optional(shortText("L'adresse", { min: 1, max: 300, required: false })),
  websiteUrl: httpsUrl("Le site web"),
  phone: optional(phoneSN("Le téléphone")),
  nextAction: optional(shortText("La prochaine action", { min: 1, max: 200, required: false })),
  nextActionAt: optional(z.string().datetime({ offset: true })),
  ownerUserId: optional(z.string().uuid("Le responsable n'est pas valide.")),
});
export type IntelligenceProspectCreateInput = z.output<typeof intelligenceProspectCreateSchema>;

export interface IntelligenceProspectQuery {
  status?: ProspectStatus;
  sector?: string;
  city?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export const intelligenceSourceCreateSchema = z.object({
  type: z.enum(INTELLIGENCE_SOURCE_TYPES),
  url: optional(
    z
      .string()
      .trim()
      .url("La source doit être une URL valide.")
      .refine((value) => /^https?:\/\//i.test(value), "La source doit utiliser HTTP ou HTTPS."),
  ),
  title: optional(shortText("Le titre de la source", { min: 1, max: 300, required: false })),
  excerpt: optional(z.string().trim().max(4000, "L'extrait ne peut pas dépasser 4 000 caractères.")),
  publisher: optional(shortText("L'éditeur", { min: 1, max: 200, required: false })),
  publishedAt: optional(z.string().datetime({ offset: true })),
  accessedAt: z.string().datetime({ offset: true }),
});
export type IntelligenceSourceCreateInput = z.output<typeof intelligenceSourceCreateSchema>;

export const intelligenceEvidenceCreateSchema = z
  .object({
    sourceId: z.string().uuid("La source n'est pas valide."),
    claimType: z.enum(INTELLIGENCE_CLAIM_TYPES),
    statement: z
      .string()
      .trim()
      .min(3, "La preuve doit contenir au moins 3 caractères.")
      .max(4000, "La preuve ne peut pas dépasser 4 000 caractères."),
    status: z.enum(INTELLIGENCE_EVIDENCE_STATUSES),
    confidence: z.enum(INTELLIGENCE_CONFIDENCE_LEVELS),
  })
  .refine((value) => value.claimType !== "VERIFIED" || value.status === "VERIFIEE", {
    path: ["status"],
    message: "Un fait vérifié doit avoir le statut « Vérifiée ».",
  });
export type IntelligenceEvidenceCreateInput = z.output<typeof intelligenceEvidenceCreateSchema>;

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
