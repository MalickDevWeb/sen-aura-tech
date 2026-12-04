/**
 * Profils métier de l'utilisateur connecté (multi-profils). Voir contract/endpoints.ts (domaine « profiles »).
 * Réponses passées par ../mappers/account.ts (lignes snake_case du contrat).
 */
import type { ProfileActivationRequestDTO } from "../contract/types";
import { request } from "../transport";
import { f, mapped, shape } from "../mappers/core";
import { PROFILE_TYPES, toProfileList, toProfileRow, toProfileSubscriptionRow } from "../mappers/account";

/** Ligne serveur → profil utilisé par l'interface (déplacé dans ../mappers/account.ts, ré-exporté ici). */
export { toUserProfile } from "../mappers/account";

/** Profil actif illisible → CLIENT (le moins de droits). */
const switched = shape({
  activeProfile: f.oneOf(PROFILE_TYPES, "CLIENT"),
  profile: f.nullable(toProfileRow),
});

export const profilesApi = {
  list() {
    return mapped(request("GET", "/api/profiles"), toProfileList);
  },

  /** Demande d'activation : le profil reste PENDING / PENDING_PAYMENT jusqu'à validation par l'admin. */
  requestActivation(body: ProfileActivationRequestDTO) {
    return mapped(
      request("POST", "/api/profiles", { body }),
      shape({ profile: f.obj(toProfileRow), subscription: f.obj(toProfileSubscriptionRow) }),
    );
  },

  /**
   * Bascule de profil : `idOrBase` = id d'un profil ACTIF, ou "CLIENT" / rôle principal du compte.
   * Le serveur remplace le cookie `sat_session` (profil actif) ; aucun jeton dans la réponse.
   */
  switchTo(idOrBase: string) {
    return mapped(request("POST", `/api/profiles/${encodeURIComponent(idOrBase)}/switch`), switched);
  },
};
