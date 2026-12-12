/**
 * Recrutement (contrat : contract/domains/recrutement.ts ; api/contracts/v1/contenu.yaml).
 * Public : offres publiées. Équipe : offres (contenu.recrutement) et candidatures reçues (contenu.talents).
 * Réponses passées par ../mappers/recrutement.ts. Le dépôt d'une candidature : communityApi.submitCv.
 */
import type { OfferType, OfferStatus } from "@/domains/contenu";
import type {
  CvDecisionInput,
  CvSubmissionFilters,
  OfferStatusInput,
  RecruitmentOfferInput,
} from "../contract/domains/recrutement";
import { request } from "../transport";
import type { ApiResult } from "../transport/types";
import { mapped } from "../mappers/core";
import {
  toCvSubmissionDetail,
  toCvSubmissionPage,
  toOneCvSubmission,
  toOneOffer,
  toPublicOffers,
  toRecruitmentOffers,
} from "../mappers/recrutement";

const OFFERS = "/api/v1/contenu/admin/offres-recrutement";
const CVS = "/api/v1/contenu/admin/candidatures-cv";
const enc = encodeURIComponent;

/** Corps d'erreur : erreurs par champ (400), gardées telles quelles par `mapped`. */
export interface RecruitmentErrorBody {
  fieldErrors?: Record<string, string>;
}
const withErrors = <T>(call: Promise<ApiResult<T>>) => call as Promise<ApiResult<T & RecruitmentErrorBody>>;

export const recrutementApi = {
  /** GET /api/v1/contenu/offres-recrutement — public : offres publiées dans leur délai. */
  publicOffers(type?: OfferType) {
    return mapped(request("GET", "/api/v1/contenu/offres-recrutement", { query: { type } }), toPublicOffers);
  },
  /** GET …/admin/offres-recrutement — toutes les offres (brouillons compris). */
  offers(status?: OfferStatus) {
    return mapped(request("GET", OFFERS, { query: { status } }), toRecruitmentOffers);
  },
  /** POST …/admin/offres-recrutement — offre créée en BROUILLON. */
  createOffer(input: RecruitmentOfferInput) {
    return withErrors(mapped(request("POST", OFFERS, { body: input }), toOneOffer));
  },
  /** PUT …/admin/offres-recrutement/:id — texte remplacé, statut inchangé. */
  updateOffer(id: string, input: RecruitmentOfferInput) {
    return withErrors(mapped(request("PUT", `${OFFERS}/${enc(id)}`, { body: input }), toOneOffer));
  },
  /** PUT …/admin/offres-recrutement/:id/statut — publier, marquer pourvue, fermer. */
  setOfferStatus(id: string, input: OfferStatusInput) {
    return mapped(request("PUT", `${OFFERS}/${enc(id)}/statut`, { body: input }), toOneOffer);
  },
  /** GET …/admin/candidatures-cv — filtres et page (20 par page). */
  submissions(filters: CvSubmissionFilters = {}) {
    return mapped(request("GET", CVS, { query: { ...filters } }), toCvSubmissionPage);
  },
  /** GET …/admin/candidatures-cv/:id — candidature complète, et `cvDownloadUrl` (lien signé, 10 min) s'il y a un CV. */
  submission(id: string) {
    return mapped(request("GET", `${CVS}/${enc(id)}`), toCvSubmissionDetail);
  },
  /** PUT …/admin/candidatures-cv/:id/statut — décision (statut + note interne). */
  decide(id: string, input: CvDecisionInput) {
    return withErrors(mapped(request("PUT", `${CVS}/${enc(id)}/statut`, { body: input }), toOneCvSubmission));
  },
  /** DELETE …/admin/candidatures-cv/:id — suppression définitive avec PIN de confirmation. */
  deleteSubmission(id: string, confirmationPin: string) {
    return mapped(
      request("DELETE", `${CVS}/${enc(id)}`, { body: { pin: confirmationPin } }),
      (raw: unknown) => raw as { deleted: boolean },
    );
  },
};
