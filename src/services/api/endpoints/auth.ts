/** Authentification : PIN, session, inscription. Voir contract/endpoints.ts (domaine « auth »). */
import type { AccountDTO, SessionDTO, UserRole } from "../contract/types";
import { request } from "../transport";
import { setAuthToken } from "../transport/token";
import type { ApiResult } from "../transport/types";

export interface RegisterInput {
  fullName: string;
  /** 9 chiffres */
  phone: string;
  email?: string;
  pin: string;
  role: UserRole;
  region: string;
}

export interface UniquenessResult {
  available: boolean;
  isPhoneTaken: boolean;
  isEmailTaken: boolean;
}

/** Garde le jeton reçu en mémoire. */
function keepToken<T extends { token?: string } | null>(res: ApiResult<T>): ApiResult<T> {
  if (res.ok && res.data?.token) setAuthToken(res.data.token);
  return res;
}

export const authApi = {
  /** Connexion téléphone + PIN. 404 = numéro sans compte, 401 = PIN faux, 403 = bloqué. */
  async verifyPin(phone: string, pin: string) {
    return keepToken(
      await request<{ account: AccountDTO; token: string }>("POST", "/api/auth/verify-pin", { body: { phone, pin } }),
    );
  },

  /** Restaure la session (cookie httpOnly / « cookie » simulé) après un rechargement. */
  async restoreSession() {
    return keepToken(await request<SessionDTO>("GET", "/api/auth/session"));
  },

  async logout() {
    const res = await request<{}>("POST", "/api/auth/logout");
    setAuthToken(null);
    return res;
  },

  updatePin(currentPin: string, newPin: string) {
    return request<{ message?: string }>("POST", "/api/auth/update-pin", { body: { currentPin, newPin } });
  },

  checkUniqueness(phone: string, email?: string) {
    return request<UniquenessResult>("POST", "/api/auth/check-uniqueness", { body: { phone, email: email || "" } });
  },

  /** Inscription : crée le compte, ouvre la session (jeton + cookie). 409 = numéro / email déjà pris. */
  async register(input: RegisterInput) {
    return keepToken(
      await request<{ user: AccountDTO; account: AccountDTO; token: string }>("POST", "/api/db/users/sync", {
        body: {
          user: {
            fullName: input.fullName,
            phone: input.phone,
            email: input.email,
            role: input.role,
            region: input.region,
          },
          pin: input.pin,
        },
      }),
    );
  },
};
