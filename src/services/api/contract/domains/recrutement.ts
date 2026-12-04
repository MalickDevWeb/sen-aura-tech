/**
 * Contrat API — Recrutement (contexte contenu) : offres publiées par l'équipe, candidatures (vivier, offre,
 * bénévolat, participation) et décisions. Point d'entrée : schémas, DTO et routes rangés dans ./recrutement/.
 */
export * from "./recrutement/schemas";
export type {
  RecruitmentOfferDTO,
  PublicOfferDTO,
  CvSubmissionDTO,
  CvSubmissionPageDTO,
  CvSubmissionFilters,
} from "./recrutement/dtos";
export { RECRUTEMENT_ENDPOINTS } from "./recrutement/endpoints";
