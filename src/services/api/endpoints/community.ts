/**
 * Communauté — dépôt d'une candidature : vivier, offre, bénévolat, participation (contrat : contract/domains/recrutement.ts).
 * Réponses passées par ../mappers/platform.ts.
 */
import type { CvSubmissionInput } from "../contract/domains/recrutement";
import { request } from "../transport";
import { mapped } from "../mappers/core";
import { toCvSubmitted } from "../mappers/platform";

export const communityApi = {
  /** POST /api/community/cv-submission — public. */
  submitCv(input: CvSubmissionInput) {
    return mapped(request("POST", "/api/community/cv-submission", { body: input }), toCvSubmitted);
  },
};
