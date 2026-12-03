/** Contrat API, espaces client et prestataire : spécification des routes. */
import type { BookingDTO, QuoteRequestDTO } from "../../types";
import type { EndpointSpec } from "../../endpoints";
import { CLIENT_PRO_PROFILE_ENDPOINTS } from "./endpoints-client-profile";
import { PRO_MISSIONS_ENDPOINTS } from "./endpoints-missions";
import { PRO_PORTFOLIO_ENDPOINTS } from "./endpoints-portfolio";

export const WORKSPACE_ENDPOINTS: EndpointSpec[] = [
  ...CLIENT_PRO_PROFILE_ENDPOINTS,
  ...PRO_MISSIONS_ENDPOINTS,
  ...PRO_PORTFOLIO_ENDPOINTS,
];

/** Types réexportés pour les fonctions typées et les features (évite les imports croisés). */
export type { BookingDTO, QuoteRequestDTO };
