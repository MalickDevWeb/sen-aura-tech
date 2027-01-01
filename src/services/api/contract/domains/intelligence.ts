/** Contrat API — prospection SEN AURA et preuves reliées aux sources, avec analyse humaine vérifiable. */
import type { CommercialEvidence, ProspectStatus, SourceType } from "@/domains/intelligence";
import { phoneSN, shortText, httpsUrl, z } from "@/shared/validation";
import { INTELLIGENCE_ENDPOINTS as BASE_INTELLIGENCE_ENDPOINTS } from "./intelligence-endpoints";
import { INTELLIGENCE_OUTCOME_ENDPOINTS } from "./intelligence-outcomes";

export {
  INTELLIGENCE_DISCOVERY_CATEGORIES,
  INTELLIGENCE_DISCOVERY_CITIES,
  INTELLIGENCE_DISCOVERY_DEPARTMENTS,
  INTELLIGENCE_DISCOVERY_SCOPE,
  intelligenceDiscoverySearchSchema,
  type IntelligenceDiscoveryCategory,
  type IntelligenceDailyCandidateDTO,
  type IntelligenceDiscoveryResultDTO,
  type IntelligenceDiscoverySourceDTO,
  type IntelligenceDiscoverySearchInput,
  type IntelligenceProspectCandidateDTO,
} from "./intelligence-discovery";
export { type IntelligenceOutcomeAnalyticsDTO, type IntelligenceOutcomeMetricDTO } from "./intelligence-outcomes";
export type {
  IntelligenceProspectMonitoringChangeDTO,
  IntelligenceProspectMonitoringDTO,
  IntelligenceProspectMonitoringStatus,
} from "./intelligence-monitoring";
export const INTELLIGENCE_ENDPOINTS = [...BASE_INTELLIGENCE_ENDPOINTS, ...INTELLIGENCE_OUTCOME_ENDPOINTS];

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
  "OPENSTREETMAP",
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

export interface IntelligenceProspectActivityDTO {
  id: string;
  prospectId: string;
  actorUserId?: string;
  activityType: "STATUS_CHANGE" | "NEXT_ACTION" | "CALL" | "EMAIL" | "MEETING" | "NOTE" | "QUOTE" | "PAYMENT";
  title: string;
  occurredAt: string;
  detail?: string;
}

export interface IntelligenceProspectScoreFactorDTO {
  name: string;
  score: number;
  weight: number;
  rationale: string;
}

export interface IntelligenceProspectAnalysisDTO {
  id: string;
  prospectId: string;
  summary: string;
  likelyNeeds: string[];
  opportunities: string[];
  risks: string[];
  score: number;
  scoreBreakdown: IntelligenceProspectScoreFactorDTO[];
  reliabilityScore?: number;
  verifiedEvidenceCount?: number;
  totalEvidenceCount?: number;
  humanValidated: boolean;
  validatedAt?: string;
  validatedByUserId?: string;
  createdAt: string;
}

export type IntelligenceProspectStatusCountsDTO = Record<ProspectStatus, number>;

export interface IntelligenceProspectStatisticsDTO {
  total: number;
  byStatus: IntelligenceProspectStatusCountsDTO;
}

export interface IntelligenceActivityCreateInput {
  type: "CALL" | "EMAIL" | "MEETING" | "NOTE" | "QUOTE" | "PAYMENT";
  title: string;
  detail?: string;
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
  overdue?: boolean;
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

export const intelligenceStatusChangeSchema = z.object({
  status: z.enum(INTELLIGENCE_PROSPECT_STATUSES),
});

export const intelligenceNextActionSchema = z.object({
  nextAction: shortText("La prochaine action", { min: 2, max: 200 }),
  nextActionAt: optional(z.string().datetime({ offset: true })),
});
export type IntelligenceNextActionInput = z.output<typeof intelligenceNextActionSchema>;

export const intelligenceActivityCreateSchema = z.object({
  type: z.enum(["CALL", "EMAIL", "MEETING", "NOTE", "QUOTE", "PAYMENT"]),
  title: z
    .string()
    .trim()
    .min(2, "Le titre de l'activité : 2 caractères minimum.")
    .max(200, "Le titre de l'activité : 200 caractères maximum."),
  detail: z
    .union([
      z.literal("").transform(() => undefined),
      z.string().trim().max(4000, "Le détail ne peut pas dépasser 4 000 caractères."),
    ])
    .optional(),
});
