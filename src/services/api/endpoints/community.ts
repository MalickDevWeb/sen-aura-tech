/** Communauté — vivier de talents (contrat : contract/domains/quotes.ts). */
import type { CvSubmissionInput } from "../contract/domains/quotes";
import { request } from "../transport";

export const communityApi = {
  /** POST /api/community/cv-submission — public. */
  submitCv(input: CvSubmissionInput) {
    return request<{ submissionId: string; updated?: boolean }>("POST", "/api/community/cv-submission", {
      body: input,
    });
  },
};
