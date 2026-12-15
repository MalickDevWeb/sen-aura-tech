/**
 * Contrat API — domaine d. Espace client, espace prestataire.
 * Fichier propre à ce domaine : chaque route spécifiée ici remplace automatiquement l'entrée « todo »
 * correspondante (même méthode + chemin) dans contract/endpoints.ts. Types du domaine : déclarés ici (export).
 *
 * Règles communes :
 * - Espace client (`/api/client/*`) : toute session valide ; le serveur ne renvoie QUE les données de
 *   l'utilisateur du jeton (jamais de filtre côté navigateur, jamais de paramètre `userId` accepté).
 * - Espace prestataire (`/api/pro/*`) : rôle PROFESSIONAL (l'admin passe). Un prestataire dont le profil n'est pas
 *   validé (proStatus EN_ATTENTE / essai expiré / suspendu) reçoit 403 « profil en attente » sur toutes les routes
 *   sauf GET /api/pro/profile. La fiche prestataire est liée au compte (`providers.userId`).
 * - Champs gérés par la plateforme, jamais modifiables par le prestataire : note, nombre d'avis, certification
 *   (`verified`), nombre de missions terminées, identifiants. Ils sont ignorés s'ils sont envoyés.
 */
// Point d'entrée : DTO, schémas et routes rangés dans ./workspace/
export type {
  ClientOrderDTO,
  ClientCourseDTO,
  ClientTicketDTO,
  ClientStatsDTO,
  ProMissionStatus,
  ProMissionStep,
  ProMissionDTO,
  ProProfileDTO,
  ProProfileUpdateDTO,
  ProStatsDTO,
  ProPayoutMethod,
  ProPayoutDTO,
  ProEarningsDTO,
  PortfolioItemDTO,
  PortfolioInputDTO,
} from "./workspace/dtos";
export type { ServiceOfferDTO } from "../types";
export {
  WORKSPACE_LIMITS,
  SERVICE_PRICING_MODES,
  PRO_CATEGORIES,
  PRO_PAYOUT_METHODS,
  PRO_MISSION_STEPS,
  CLIENT_TICKET_CATEGORIES,
  mediaUrl,
} from "./workspace/dtos";
export type {
  ProProfileInput,
  ProProfileUpdateInput,
  ProPayoutInput,
  ProMissionStatusInput,
  ProBookingStatusInput,
  PortfolioInput,
} from "./workspace/schemas";
export {
  proProfileSchema,
  proProfileUpdateSchema,
  proPayoutSchema,
  proMissionStatusSchema,
  PRO_BOOKING_STATUSES,
  proBookingStatusSchema,
  portfolioSchema,
  portfolioUpdateSchema,
} from "./workspace/schemas";
export { WORKSPACE_ENDPOINTS } from "./workspace/endpoints";
