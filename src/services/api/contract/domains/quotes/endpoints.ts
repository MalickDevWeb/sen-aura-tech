/** Contrat API, domaine a : spécification des routes (méthode, chemin, accès, erreurs). */
import type { EndpointSpec } from "../../endpoints";
import { QUOTES_SUPPORT_ENDPOINTS } from "./endpoints-quotes-support";
import { COMMUNITY_PARTNERS_ENDPOINTS } from "./endpoints-partners";
import { DOCUMENTS_NOTIFICATIONS_AI_ENDPOINTS } from "./endpoints-documents";

export const QUOTES_ENDPOINTS: EndpointSpec[] = [
  ...QUOTES_SUPPORT_ENDPOINTS,
  ...COMMUNITY_PARTNERS_ENDPOINTS,
  ...DOCUMENTS_NOTIFICATIONS_AI_ENDPOINTS,
];
