/** Profils métier de l'utilisateur connecté (multi-profils). Voir contract/endpoints.ts (domaine « profiles »). */
import type {
  ProfileActivationRequestDTO,
  ProfileRowDTO,
  ProfileSubscriptionDTO,
  ProfileSubscriptionRowDTO,
  ProfileType,
  UserProfileDataDTO,
} from "../contract/types";
import { request } from "../transport";
import { setAuthToken } from "../transport/token";

/** Ligne serveur → profil utilisé par l'interface. */
export function toUserProfile(row: ProfileRowDTO, fallback: { fullName: string; region: string }): UserProfileDataDTO {
  const latest: ProfileSubscriptionRowDTO | undefined = row.subscriptions?.[0];
  const status = (
    latest?.status === "SUSPENDED" ? "EXPIRED" : latest?.status || "PENDING_PAYMENT"
  ) as ProfileSubscriptionDTO["status"];
  return {
    type: row.profile_type,
    active: row.status === "ACTIVE" && (status === "ACTIVE" || status === "TRIAL"),
    title: row.profile_type,
    displayName: row.display_name || fallback.fullName,
    companyOrBoutiqueName: row.company_name || undefined,
    academyName: row.academy_name || undefined,
    professionOrCategory: row.profession || undefined,
    bioOrDescription: row.bio || undefined,
    region: row.region || fallback.region,
    address: row.address || undefined,
    subscription: {
      profileType: row.profile_type,
      planId: latest?.plan_id || "pending",
      planName: latest?.plan_name || "En attente",
      billingCycle: (latest?.billing_cycle || "MONTHLY") as ProfileSubscriptionDTO["billingCycle"],
      priceFCFA: Number(latest?.price_fcfa || 0),
      status,
      trialEndsAt: latest?.trial_ends_at || undefined,
      expiresAt: latest?.expires_at || undefined,
      features: latest?.features || [],
      activatedAt: latest?.created_at || row.created_at,
    },
    createdAt: row.created_at,
  };
}

export const profilesApi = {
  list() {
    return request<{ profiles: ProfileRowDTO[] }>("GET", "/api/profiles");
  },

  /** Demande d'activation : le profil reste PENDING / PENDING_PAYMENT jusqu'à validation par l'admin. */
  requestActivation(body: ProfileActivationRequestDTO) {
    return request<{ profile: ProfileRowDTO; subscription: ProfileSubscriptionRowDTO }>("POST", "/api/profiles", {
      body,
    });
  },

  /**
   * Bascule de profil : `idOrBase` = id d'un profil ACTIF, ou "CLIENT" / rôle principal du compte.
   * Le serveur renvoie un nouveau jeton (profil actif) et met à jour le cookie de session.
   */
  async switchTo(idOrBase: string) {
    const res = await request<{ activeProfile: ProfileType; profile: ProfileRowDTO | null; token: string }>(
      "POST",
      `/api/profiles/${encodeURIComponent(idOrBase)}/switch`,
    );
    if (res.ok && res.data?.token) setAuthToken(res.data.token);
    return res;
  },
};
