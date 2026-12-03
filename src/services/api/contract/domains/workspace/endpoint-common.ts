/** Contrat API, espaces client et prestataire : erreurs communes et fabrique des lectures de l'espace client. */
import type { EndpointError, EndpointSpec } from "../../endpoints";
import { D } from "./schemas";

export const E401: EndpointError = { status: 401, when: "Pas de session valide" };
export const E403_RO: EndpointError = { status: 403, when: "Jeton « Voir comme » (lecture seule)" };
export const E403_PRO: EndpointError = {
  status: 403,
  when: "Rôle autre que PROFESSIONAL, ou profil Prestataire non validé (« en attente »)",
};

export const clientRead = (id: string, path: string, response: string, notes: string): EndpointSpec => ({
  id,
  method: "GET",
  path,
  auth: "user",
  request: "Aucun paramètre (l'utilisateur est celui du jeton)",
  response,
  errors: [E401],
  notes,
  status: "done",
  owner: D,
});
