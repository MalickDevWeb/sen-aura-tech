/** Avis clients & fiabilité (contrat : contract/domains/reviews.ts). Réponses passées par ../mappers/reviews.ts. */
import type { ReviewCreateInput, ReviewStatus } from "../contract/domains/reviews";
import { request } from "../transport";
import { f, mapped, shape } from "../mappers/core";
import { toReliabilityRow, toReliabilitySummary, toReview, toReviewableItem } from "../mappers/reviews";

const enc = encodeURIComponent;

const oneReview = shape({ review: f.obj(toReview) });
const reviewList = shape({ reviews: f.list(toReview) });

export const reviewsApi = {
  /** Éléments terminés que le client peut noter. */
  pending() {
    return mapped(request("GET", "/api/reviews/pending"), shape({ items: f.list(toReviewableItem) }));
  },
  mine() {
    return mapped(request("GET", "/api/reviews/mine"), reviewList);
  },
  create(input: ReviewCreateInput) {
    return mapped(request("POST", "/api/reviews", { body: input }), oneReview);
  },
  /** Prestataire, vendeur, formateur : avis reçus + indice de fiabilité. */
  received() {
    return mapped(
      request("GET", "/api/reviews/received"),
      shape({ reviews: f.list(toReview), summary: f.obj(toReliabilitySummary) }),
    );
  },
  /** Admin */
  reliability() {
    return mapped(request("GET", "/api/admin/reliability"), shape({ rows: f.list(toReliabilityRow) }));
  },
  adminList(userId?: string) {
    return mapped(request("GET", "/api/admin/reviews", { query: userId ? { userId } : undefined }), reviewList);
  },
  setStatus(id: string, status: ReviewStatus) {
    return mapped(request("PUT", `/api/admin/reviews/${enc(id)}/status`, { body: { status } }), oneReview);
  },
};
