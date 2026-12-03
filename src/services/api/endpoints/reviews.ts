/** Avis clients & fiabilité (contrat : contract/domains/reviews.ts). */
import type {
  ReliabilityRowDTO,
  ReliabilitySummaryDTO,
  ReviewCreateInput,
  ReviewDTO,
  ReviewableItemDTO,
  ReviewStatus,
} from "../contract/domains/reviews";
import { request } from "../transport";

const enc = encodeURIComponent;

export const reviewsApi = {
  /** Éléments terminés que le client peut noter. */
  pending() {
    return request<{ items: ReviewableItemDTO[] }>("GET", "/api/reviews/pending");
  },
  mine() {
    return request<{ reviews: ReviewDTO[] }>("GET", "/api/reviews/mine");
  },
  create(input: ReviewCreateInput) {
    return request<{ review: ReviewDTO }>("POST", "/api/reviews", { body: input });
  },
  /** Prestataire, vendeur, formateur : avis reçus + indice de fiabilité. */
  received() {
    return request<{ reviews: ReviewDTO[]; summary: ReliabilitySummaryDTO }>("GET", "/api/reviews/received");
  },
  /** Admin */
  reliability() {
    return request<{ rows: ReliabilityRowDTO[] }>("GET", "/api/admin/reliability");
  },
  adminList(userId?: string) {
    return request<{ reviews: ReviewDTO[] }>("GET", "/api/admin/reviews", { query: userId ? { userId } : undefined });
  },
  setStatus(id: string, status: ReviewStatus) {
    return request<{ review: ReviewDTO }>("PUT", `/api/admin/reviews/${enc(id)}/status`, { body: { status } });
  },
};
