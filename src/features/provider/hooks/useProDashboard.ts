/**
 * Données et actions de l'espace Prestataire Pro : point d'entrée, le code vit dans useProDashboard/
 * (constants.ts : types, régions, messages d'erreur ; useProDashboard.ts : le hook).
 */
export type { MissionStatus, Mission, PayoutMethod, Feedback, PayoutResult } from "./useProDashboard/constants";
export {
  ACTIVE_STATUSES,
  AVAILABLE_REGIONS,
  PRO_FORBIDDEN_MESSAGE,
  proErrorMessage,
} from "./useProDashboard/constants";
export { useProDashboard, type ProDashboardState } from "./useProDashboard/useProDashboard";
