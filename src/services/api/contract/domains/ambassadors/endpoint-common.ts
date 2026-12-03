/** Contrat API, domaine e : propriétaire, erreurs communes et périmètre d'accès des routes. */
import type { EndpointError } from "../../endpoints";

export const OWNER = "e-ambassadeurs" as const;
export const E401: EndpointError = { status: 401, when: "Pas de session valide" };
export const E403_ADMIN: EndpointError = {
  status: 403,
  when: "Réservé à l'administration, ou jeton « Voir comme » (écriture)",
};
export const E403_AMB: EndpointError = {
  status: 403,
  when: "Compte sans candidature d'ambassadeur VALIDE rattachée, ou jeton « Voir comme » (écriture)",
};
export const SCOPE =
  "Session + candidature VALIDE rattachée au compte (l'admin passe toujours). Le matricule est celui de la session.";
