/**
 * Communauté — vivier de talents (contrat : contract/domains/quotes.ts).
 * Réponses passées par ../mappers/platform.ts.
 */
import type { CvSubmissionInput } from "../contract/domains/quotes";
import { request } from "../transport";
import { mapped } from "../mappers/core";
import { toCvSubmitted } from "../mappers/platform";

export const communityApi = {
  /** POST /api/community/cv-submission — public. */
  submitCv(input: CvSubmissionInput) {
    return mapped(request("POST", "/api/community/cv-submission", { body: input }), toCvSubmitted);
  },
};
