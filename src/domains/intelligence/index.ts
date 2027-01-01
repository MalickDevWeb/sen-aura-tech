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
  | "OPENSTREETMAP"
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

export function canTransitionProspectStatus(current: ProspectStatus, next: ProspectStatus): boolean {
  if (current === next) return true;
  return (
    (current === "NOUVEAU" && ["QUALIFIE", "DEVIS", "PERDU"].includes(next)) ||
    (current === "QUALIFIE" && ["CONTACTE", "DEVIS", "PERDU"].includes(next)) ||
    (current === "CONTACTE" && ["RENDEZ_VOUS", "DEVIS", "PERDU"].includes(next)) ||
    (current === "RENDEZ_VOUS" && ["DEVIS", "PERDU"].includes(next)) ||
    (current === "DEVIS" && ["GAGNE", "PERDU"].includes(next))
  );
}

export type CommercialQuoteStatus = "EN_ATTENTE" | "EN_ETUDE" | "PROPOSITION_ENVOYEE" | "VALIDE" | "REFUSE" | "ANNULE";
export type CommercialPaymentStatus = "EN_ATTENTE" | "PAYE" | "PARTIELLEMENT_REMBOURSE" | "REMBOURSE";

export type CommercialOutcome = "SANS_DEVIS" | "EN_COURS" | "CONTRAT_ACCEPTE" | "VENTE_CONFIRME" | "PERDU";

export interface CommercialOutcomeResult {
  outcome: CommercialOutcome;
  label: string;
  quoteId?: string;
}

export function deriveCommercialOutcome(
  quotes: readonly {
    id: string;
    status: CommercialQuoteStatus;
    paymentStatus?: CommercialPaymentStatus;
  }[],
): CommercialOutcomeResult {
  if (quotes.length === 0) return { outcome: "SANS_DEVIS", label: "Aucun devis" };

  const paid = quotes.find((quote) => quote.paymentStatus === "PAYE");
  if (paid) return { outcome: "VENTE_CONFIRME", label: "Vente confirmée", quoteId: paid.id };

  const partial = quotes.find((quote) => quote.paymentStatus === "PARTIELLEMENT_REMBOURSE");
  if (partial) return { outcome: "VENTE_CONFIRME", label: "Paiement partiel confirmé", quoteId: partial.id };

  const refunded = quotes.find((quote) => quote.paymentStatus === "REMBOURSE");
  if (refunded) return { outcome: "PERDU", label: "Paiement remboursé", quoteId: refunded.id };

  const lost = quotes.find((quote) => quote.status === "REFUSE" || quote.status === "ANNULE");
  if (lost) return { outcome: "PERDU", label: "Affaire perdue", quoteId: lost.id };

  const accepted = quotes.find((quote) => quote.status === "VALIDE");
  if (accepted) return { outcome: "CONTRAT_ACCEPTE", label: "Contrat accepté", quoteId: accepted.id };

  return { outcome: "EN_COURS", label: "Affaire en cours", quoteId: quotes[0]?.id };
}

export function formatCommercialReferrals(quote: {
  referrerName?: string;
  referrerCode?: string;
  partnerName?: string;
  partnerCode?: string;
}): string[] {
  return [
    (quote.referrerName || quote.referrerCode) && `Ambassadeur : ${quote.referrerName || quote.referrerCode}`,
    (quote.partnerName || quote.partnerCode) && `Partenaire : ${quote.partnerName || quote.partnerCode}`,
  ].filter((value): value is string => Boolean(value));
}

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
  if (evidence.status === "VERIFIEE" && !evidence.verifiedAt)
    return "Une information vérifiée doit avoir une date de vérification.";
  if (evidence.status === "VERIFIEE" && !evidence.verifiedByUserId)
    return "Une information vérifiée doit avoir un responsable.";
  return null;
}

export { suggestCommercialProjects, type CommercialProjectIdea } from "./project-ideas";
export { findProspectOutcomeBenchmark } from "./outcome-benchmark";
export {
  buildProspectContactPlaybook,
  type ProspectContactChannel,
  type ProspectContactPlaybook,
  type VerifiedContactFact,
} from "./contact-playbook";
export { scoreProspect, type CommercialAnalysis, type ProspectScore } from "./scoring";
