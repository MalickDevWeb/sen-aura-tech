/**
 * Domaine INTELLIGENCE COMMERCIALE : modèles et règles d'interprétation des prospects.
 * Les données publiques restent distinctes des hypothèses et des faits vérifiés.
 */

export type IntelligenceRecordType = "FACT" | "HYPOTHESIS" | "VERIFIED";

export type SourceType =
  | "OFFICIAL_SITE"
  | "PUBLIC_DIRECTORY"
  | "NEWS"
  | "SOCIAL_NETWORK"
  | "CSV_IMPORT"
  | "MANUAL"
  | "GOOGLE_PLACES"
  | "OTHER";

export type ConfidenceLevel = "LOW" | "MEDIUM" | "HIGH";

export type ProspectStatus = "NOUVEAU" | "QUALIFIE" | "CONTACTE" | "RENDEZ_VOUS" | "DEVIS" | "GAGNE" | "PERDU";

export type EvidenceStatus = "A_VERIFIER" | "VERIFIEE" | "CONTRADICTOIRE";

export interface CommercialSource {
  id: string;
  type: SourceType;
  url?: string;
  title?: string;
  excerpt?: string;
  publisher?: string;
  publishedAt?: string;
  accessedAt: string;
}

export interface CommercialEvidence {
  id: string;
  sourceId: string;
  claimType: IntelligenceRecordType;
  statement: string;
  status: EvidenceStatus;
  confidence: ConfidenceLevel;
  recordedAt: string;
  verifiedAt?: string;
  verifiedByUserId?: string;
}

export interface Prospect {
  id: string;
  name: string;
  sector?: string;
  city?: string;
  address?: string;
  websiteUrl?: string;
  phone?: string;
  status: ProspectStatus;
  evidenceIds: string[];
  nextAction?: string;
  nextActionAt?: string;
  ownerUserId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProspectScore {
  needDigital: number;
  urgency: number;
  offerFit: number;
  evidenceQuality: number;
  accessibility: number;
  total: number;
  explainableFactors: string[];
}

export interface CommercialAnalysis {
  id: string;
  prospectId: string;
  summary: string;
  likelyNeeds: string[];
  opportunities: string[];
  risks: string[];
  score: ProspectScore;
  humanValidated: boolean;
  validatedAt?: string;
  validatedByUserId?: string;
  createdAt: string;
}

export const RECORD_TYPE_LABELS: Record<IntelligenceRecordType, string> = {
  FACT: "Information trouvée",
  HYPOTHESIS: "Hypothèse commerciale",
  VERIFIED: "Fait vérifié",
};

export const CONFIDENCE_LABELS: Record<ConfidenceLevel, string> = {
  LOW: "Faible",
  MEDIUM: "Moyenne",
  HIGH: "Élevée",
};

export const EVIDENCE_STATUS_LABELS: Record<EvidenceStatus, string> = {
  A_VERIFIER: "À vérifier",
  VERIFIEE: "Vérifiée",
  CONTRADICTOIRE: "Contradictoire",
};

export const PROSPECT_STATUS_LABELS: Record<ProspectStatus, string> = {
  NOUVEAU: "Nouveau",
  QUALIFIE: "Qualifié",
  CONTACTE: "Contacté",
  RENDEZ_VOUS: "Rendez-vous",
  DEVIS: "Devis",
  GAGNE: "Gagné",
  PERDU: "Perdu",
};

export function normalizeProspectName(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

export function normalizeProspectPhone(value?: string): string {
  if (!value) return "";
  const digits = value.replace(/\D/g, "");
  if (digits.startsWith("221") && digits.length === 12) return `+${digits}`;
  if (digits.startsWith("00") && digits.length > 2) return `+${digits.slice(2)}`;
  if (/^7\d{8}$/.test(digits)) return `+221${digits}`;
  return digits;
}

export function prospectDuplicateKey(prospect: Pick<Prospect, "name" | "city" | "phone">): string {
  const name = normalizeProspectName(prospect.name);
  const city = normalizeProspectName(prospect.city ?? "");
  const phone = normalizeProspectPhone(prospect.phone);
  return [name, city, phone].filter(Boolean).join("|");
}

export function isDuplicateProspect(
  existing: readonly Pick<Prospect, "name" | "city" | "phone">[],
  candidate: Pick<Prospect, "name" | "city" | "phone">,
): boolean {
  const candidateName = normalizeProspectName(candidate.name);
  const candidatePhone = normalizeProspectPhone(candidate.phone);
  return existing.some((item) => {
    if (candidatePhone && normalizeProspectPhone(item.phone) === candidatePhone) return true;
    return (
      candidateName !== "" &&
      normalizeProspectName(item.name) === candidateName &&
      normalizeProspectName(item.city ?? "") === normalizeProspectName(candidate.city ?? "")
    );
  });
}

export function validateCommercialSource(source: CommercialSource): string | null {
  if (!source.id.trim()) return "L'identifiant de la source est obligatoire.";
  if (!Number.isFinite(Date.parse(source.accessedAt))) return "La date de consultation est invalide.";
  if (source.publishedAt && !Number.isFinite(Date.parse(source.publishedAt)))
    return "La date de publication est invalide.";
  if (source.url) {
    try {
      const url = new URL(source.url);
      if (url.protocol !== "https:" && url.protocol !== "http:")
        return "La source doit utiliser une URL HTTP ou HTTPS.";
    } catch {
      return "L'adresse de la source est invalide.";
    }
  }
  return null;
}

export function validateCommercialEvidence(evidence: CommercialEvidence): string | null {
  if (!evidence.id.trim()) return "L'identifiant de la preuve est obligatoire.";
  if (!evidence.sourceId.trim()) return "Une preuve doit être reliée à une source.";
  if (evidence.statement.trim().length < 3) return "La preuve doit contenir une déclaration exploitable.";
  if (!Number.isFinite(Date.parse(evidence.recordedAt))) return "La date d'enregistrement est invalide.";
  if (evidence.claimType === "VERIFIED" && evidence.status !== "VERIFIEE")
    return "Un fait vérifié doit avoir le statut « Vérifiée ».";
  if (evidence.claimType === "VERIFIED" && !evidence.verifiedAt)
    return "Un fait vérifié doit avoir une date de vérification.";
  return null;
}

function boundedScore(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function scoreProspect(input: {
  needDigital: number;
  urgency: number;
  offerFit: number;
  evidenceQuality: number;
  accessibility: number;
  evidenceFactors?: string[];
}): ProspectScore {
  const needDigital = boundedScore(input.needDigital);
  const urgency = boundedScore(input.urgency);
  const offerFit = boundedScore(input.offerFit);
  const evidenceQuality = boundedScore(input.evidenceQuality);
  const accessibility = boundedScore(input.accessibility);
  const total = boundedScore(
    needDigital * 0.3 + urgency * 0.15 + offerFit * 0.25 + evidenceQuality * 0.2 + accessibility * 0.1,
  );
  return {
    needDigital,
    urgency,
    offerFit,
    evidenceQuality,
    accessibility,
    total,
    explainableFactors: input.evidenceFactors ?? [],
  };
}
