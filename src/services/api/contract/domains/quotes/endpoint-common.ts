/** Contrat API, domaine a : propriétaire, erreurs communes et fabrique `spec` des routes. */
import type { EndpointSpec } from "../../endpoints";

const OWNER = "a-devis-contact-communaute-partenaires-documents-ia" as const;
export const E401 = { status: 401, when: "Pas de session valide" };
export const E403_ROLE = { status: 403, when: "Rôle insuffisant ou jeton « Voir comme » (écriture)" };
export const E400 = { status: 400, when: "Requête invalide : `{ error, fieldErrors }` (un message par champ)" };

export const spec = (e: Omit<EndpointSpec, "status" | "owner">): EndpointSpec => ({
  ...e,
  status: "done",
  owner: OWNER,
});
