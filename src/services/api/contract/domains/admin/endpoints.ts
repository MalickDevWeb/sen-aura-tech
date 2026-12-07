/** Contrat API, administration : spécification des routes (comptes et profils, opérations, erreurs du site). */
import type { EndpointSpec } from "../../endpoints";
import { ADMIN_ACCOUNT_ENDPOINTS } from "./endpoints-accounts";
import { ADMIN_OPERATIONS_ENDPOINTS } from "./endpoints-operations";
import { ADMIN_SITE_ERRORS_ENDPOINTS } from "./site-errors";
import { ADMIN_TRASH_ENDPOINTS } from "./endpoints-trash";

export { ADMIN } from "./endpoint-errors";

export const ADMIN_ENDPOINTS: EndpointSpec[] = [
  ...ADMIN_ACCOUNT_ENDPOINTS,
  ...ADMIN_TRASH_ENDPOINTS,
  ...ADMIN_OPERATIONS_ENDPOINTS,
  ...ADMIN_SITE_ERRORS_ENDPOINTS,
];
