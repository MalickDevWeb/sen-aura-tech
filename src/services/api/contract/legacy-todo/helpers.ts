/** Routes historiques « todo » : fabrique `todo` et identifiants des domaines propriétaires. */
import type { EndpointAuth, EndpointOwner, EndpointSpec } from "../endpoints";

export const todo = (
  owner: EndpointOwner,
  method: EndpointSpec["method"],
  path: string,
  auth: EndpointAuth,
  usedBy: string[],
  notes?: string,
): EndpointSpec => ({
  id: `${owner.split("-")[0]}:${method} ${path}`,
  method,
  path,
  auth,
  usedBy,
  notes,
  status: "todo",
  owner,
});

export const A = "a-devis-contact-communaute-partenaires-documents-ia" as const;
export const B = "b-boutique-marketplace-vendeur" as const;
export const C = "c-academy-formateur" as const;
export const D = "d-client-prestataire" as const;
export const AMB = "e-ambassadeurs" as const;
export const F = "f-admin" as const;
