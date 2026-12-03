/** Contrat API, administration : erreurs communes et rôle requis par les routes. */
import type { UserRole } from "../../types";
import type { EndpointError } from "../../endpoints";

export const E401: EndpointError = { status: 401, when: "Pas de session valide" };
export const E403: EndpointError = { status: 403, when: "Rôle autre qu'ADMIN (dont jeton « Voir comme »)" };
export const E400V: EndpointError = {
  status: 400,
  when: "Corps invalide → { error, fieldErrors } (mêmes règles que le formulaire)",
};
export const E404: EndpointError = { status: 404, when: "Cible introuvable" };
export const ADMIN: UserRole[] = ["ADMIN"];
