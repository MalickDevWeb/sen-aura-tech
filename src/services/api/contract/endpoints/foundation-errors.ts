/** Socle du contrat : erreurs communes aux routes du socle. */
import type { EndpointError } from "../endpoints";

export const E401: EndpointError = { status: 401, when: "Pas de session valide" };
export const E403_ROLE: EndpointError = { status: 403, when: "Rôle insuffisant ou jeton « Voir comme » (écriture)" };
