/**
 * « Mon compte » (contexte identité, route v1) : le titulaire modifie son nom, son e-mail et sa région.
 * Contrat : contract/domains/identite-v1.ts. Réponse passée par ../mappers/account.ts.
 */
import type { AccountUpdateInput } from "../contract/domains/identite-v1";
import { request } from "../transport";
import { mapped } from "../mappers/core";
import { toMyAccount } from "../mappers/account";

export const accountApi = {
  /** PATCH /api/v1/identite/comptes/moi — 400 + fieldErrors, 409 e-mail déjà utilisé, 403 en « Voir comme ». */
  updateMe(input: AccountUpdateInput) {
    return mapped(request("PATCH", "/api/v1/identite/comptes/moi", { body: input }), toMyAccount);
  },
};
