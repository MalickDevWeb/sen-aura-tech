/**
 * Authentification : PIN, session, inscription. Voir contract/endpoints.ts (domaine « auth »).
 * Chaque réponse passe par un mappeur (../mappers/account.ts) : l'interface reçoit toujours la forme du contrat.
 */
import type { UserRole } from "../contract/types";
import { request } from "../transport";
import { setAuthToken } from "../transport/token";
import type { ApiResult } from "../transport/types";
import { f, mapped, shape } from "../mappers/core";
import { toAccount, toSession } from "../mappers/account";

export interface RegisterInput {
  fullName: string;
  /** 9 chiffres */
  phone: string;
  email?: string;
  pin: string;
  role: UserRole;
  region: string;
  /** Matricule du parrain mémorisé (lien ?amb=) ; ignoré sans erreur par le serveur s'il n'est pas valable. */
  referrerCode?: string;
}

export interface UniquenessResult {
  available: boolean;
  isPhoneTaken: boolean;
  isEmailTaken: boolean;
}

/** Garde le jeton reçu en mémoire. */
function keepToken<T extends { token?: string }>(res: ApiResult<T>): ApiResult<T> {
  if (res.ok && res.data?.token) setAuthToken(res.data.token);
  return res;
}

const uniqueness = shape({ available: f.bool(), isPhoneTaken: f.bool(), isEmailTaken: f.bool() });
/**
 * Inscription : `account` et `user` restent absents si le serveur ne les renvoie pas (la même route met aussi
 * à jour un compte existant et ne renvoie alors que `user`) — l'écran affiche alors l'échec, sans compte vide.
 */
const registered = shape({
  user: f.optObj(toAccount),
  account: f.optObj(toAccount),
  token: f.optStr(),
  referrerAccepted: f.optBool(),
});

export const authApi = {
  /** Connexion téléphone + PIN. 404 = numéro sans compte, 401 = PIN faux, 403 = bloqué. */
  async verifyPin(phone: string, pin: string) {
    return keepToken(
      await mapped(
        request("POST", "/api/auth/verify-pin", { body: { phone, pin } }),
        shape({ account: f.obj(toAccount), token: f.str() }),
      ),
    );
  },

  /** Restaure la session (cookie httpOnly / « cookie » simulé) après un rechargement. */
  async restoreSession() {
    return keepToken(await mapped(request("GET", "/api/auth/session"), toSession));
  },

  async logout() {
    const res = await mapped(request("POST", "/api/auth/logout"), shape({}));
    setAuthToken(null);
    return res;
  },

  updatePin(currentPin: string, newPin: string) {
    return mapped(
      request("POST", "/api/auth/update-pin", { body: { currentPin, newPin } }),
      shape({ message: f.optStr() }),
    );
  },

  checkUniqueness(phone: string, email?: string): Promise<ApiResult<UniquenessResult>> {
    return mapped(request("POST", "/api/auth/check-uniqueness", { body: { phone, email: email || "" } }), uniqueness);
  },

  /** Inscription : crée le compte, ouvre la session (jeton + cookie). 409 = numéro / email déjà pris. */
  async register(input: RegisterInput) {
    return keepToken(
      await mapped(
        request("POST", "/api/db/users/sync", {
          body: {
            user: {
              fullName: input.fullName,
              phone: input.phone,
              email: input.email,
              role: input.role,
              region: input.region,
            },
            pin: input.pin,
            referrerCode: input.referrerCode,
          },
        }),
        registered,
      ),
    );
  },
};
