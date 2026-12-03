/** Contrat API, administration : spécification des routes (comptes et profils, puis opérations). */
import type { EndpointSpec } from "../../endpoints";
import { ADMIN_ACCOUNT_ENDPOINTS } from "./endpoints-accounts";
import { ADMIN_OPERATIONS_ENDPOINTS } from "./endpoints-operations";

export { ADMIN } from "./endpoint-errors";

export const ADMIN_ENDPOINTS: EndpointSpec[] = [...ADMIN_ACCOUNT_ENDPOINTS, ...ADMIN_OPERATIONS_ENDPOINTS];
