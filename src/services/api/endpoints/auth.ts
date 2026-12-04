/**
 * Authentification : PIN, session, inscription. Voir contract/endpoints.ts (domaine « auth »).
 * Chaque réponse passe par un mappeur (../mappers/account.ts) : l'interface reçoit toujours la forme du contrat.
 *
 * Session « httpOnly pur » : le serveur pose ses cookies (`sat_session`, `sat_consultation`) et le navigateur les
 * renvoie seul. Aucune réponse ne contient de jeton ; l'état de session vient de la connexion ou de
 * `GET /api/auth/session`. Seuls l'identifiant du compte et le mode lecture seule sont recopiés pour le transport
 * (../transport/session-context.ts).
 */
import type { AccountDTO, UserRole } from "../contract/types";
import { request } from "../transport";
import { setSessionContext } from "../transport/session-context";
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

/** Connexion ou inscription réussie : le compte devient la session connue du transport (lecture seule : non). */
function rememberAccount<T extends { account?: AccountDTO }>(res: ApiResult<T>): ApiResult<T> {
  if (res.ok && res.data?.account) setSessionContext({ accountId: res.data.account.id, readOnly: false }, true);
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
  referrerAccepted: f.optBool(),
});

/**
 * Déconnexion en cours. Le store l'envoie sans l'attendre (l'écran se met à jour tout de suite) : une connexion ou une
 * inscription qui suit l'attend d'abord, sinon la réponse tardive de la déconnexion effacerait la nouvelle session.
 */
let pendingLogout: Promise<unknown> = Promise.resolve();

export const authApi = {
  /** Connexion téléphone + PIN (le serveur pose `sat_session`). 404 = numéro sans compte, 401 = PIN faux, 403 = bloqué. */
  async verifyPin(phone: string, pin: string) {
    await pendingLogout;
    return rememberAccount(
      await mapped(
        request("POST", "/api/auth/verify-pin", { body: { phone, pin } }),
        shape({ account: f.obj(toAccount) }),
      ),
    );
  },

  /**
   * État de la session lu par le serveur dans ses cookies httpOnly : après un rechargement, et après « Voir comme »
   * (démarrer / terminer). 401 = aucune session active.
   */
  async restoreSession() {
    const res = await mapped(request("GET", "/api/auth/session"), toSession);
    if (res.ok && res.data) setSessionContext({ accountId: res.data.account.id, readOnly: res.data.readOnly });
    else if (res.status === 401) setSessionContext(null);
    return res;
  },

  /** Déconnexion : le serveur efface `sat_session` et `sat_consultation`. */
  async logout() {
    setSessionContext(null);
    const done = mapped(request("POST", "/api/auth/logout"), shape({}));
    pendingLogout = done.catch(() => undefined);
    return done;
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

  /** Inscription : crée le compte, ouvre la session (cookie `sat_session`). 409 = numéro / email déjà pris. */
  async register(input: RegisterInput) {
    await pendingLogout;
    return rememberAccount(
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
