/**
 * Communauté — dépôt d'une candidature : vivier, offre, bénévolat, participation (contrat : contract/domains/recrutement.ts).
 * Réponses passées par ../mappers/platform.ts.
 */
import type { CvSubmissionInput } from "../contract/domains/recrutement";
import { request } from "../transport";
import { mapped } from "../mappers/core";
import { toMediaSignature } from "../mappers/medias";
import { toCvSubmitted } from "../mappers/platform";

/** Corps de POST /api/v1/contenu/candidatures-cv/signatures. */
export interface CvSignatureInput {
  size: number;
  mimeType: string;
  filename?: string;
}

export const communityApi = {
  /** POST /api/community/cv-submission — public. */
  submitCv(input: CvSubmissionInput) {
    return mapped(request("POST", "/api/community/cv-submission", { body: input }), toCvSubmitted);
  },
  /** POST /api/v1/contenu/candidatures-cv/signatures — public : 400 taille, 413 > 10 Mo, 415 pas un PDF, 429, 503. */
  signCv(body: CvSignatureInput) {
    return mapped(request("POST", "/api/v1/contenu/candidatures-cv/signatures", { body }), toMediaSignature);
  },
};
