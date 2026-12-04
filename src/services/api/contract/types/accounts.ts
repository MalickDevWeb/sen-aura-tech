/** DTO de session, comptes et demandes d activation de profil ; résultat d upload. */
import type { ProAccountStatus, ProfileType, UserRole } from "./users";

/* ------------------------------------------------------------------ */
/* Socle : authentification, session, profils (formes « fil »)         */
/* ------------------------------------------------------------------ */

/** Compte renvoyé par verify-pin, session et inscription. Ne contient jamais le PIN. */
export interface AccountDTO {
  id: string;
  /** "+221 77 100 00 01" */
  phone: string;
  /** "771000001" */
  cleanPhone: string;
  email?: string;
  fullName: string;
  role: UserRole;
  region: string;
  proStatus?: ProAccountStatus;
  proApproved?: boolean;
  trialExpiresAt?: string;
  proFreeTrialActive?: boolean;
  createdAt?: string;
}

/**
 * GET /api/auth/session — état de la session lue dans les cookies httpOnly (`sat_consultation` valable, sinon
 * `sat_session`). Aucun jeton : le navigateur ne voit jamais les cookies.
 */
export interface SessionDTO {
  account: AccountDTO;
  activeProfile: ProfileType | null;
  /** Consultation « Voir comme » (admin) : lecture seule. */
  readOnly: boolean;
  /** Id de l'admin qui consulte (consultation seulement), sinon null. */
  impersonatedBy: string | null;
  /** Fin de validité de la session (ISO). */
  expiresAt: string;
}

/** Abonnement d'un profil, tel que renvoyé par GET /api/profiles (snake_case). */
export interface ProfileSubscriptionRowDTO {
  id: string;
  user_profile_id?: string;
  plan_id: string;
  plan_name: string;
  billing_cycle: string;
  price_fcfa: number;
  payment_method?: string;
  status: "ACTIVE" | "TRIAL" | "EXPIRED" | "PENDING_PAYMENT" | "SUSPENDED";
  trial_ends_at?: string | null;
  expires_at?: string | null;
  features: string[];
  created_at: string;
}

/** Profil métier d'un utilisateur, tel que renvoyé par GET /api/profiles (snake_case). */
export interface ProfileRowDTO {
  id: string;
  user_id: string;
  profile_type: "VENDEUR" | "PROFESSIONAL" | "FORMATEUR" | "AMBASSADOR";
  status: "ACTIVE" | "PENDING" | "SUSPENDED";
  display_name: string | null;
  company_name: string | null;
  academy_name: string | null;
  profession: string | null;
  bio: string | null;
  region: string | null;
  address: string | null;
  created_at: string;
  /** Date d'archivage (profil ARCHIVE, après suppression) ; jamais renvoyée par les listes ni la bascule. */
  archived_at?: string | null;
  /** Du plus récent au plus ancien. */
  subscriptions: ProfileSubscriptionRowDTO[];
}

/** Corps de POST /api/profiles (demande d'activation d'un profil). */
export interface ProfileActivationRequestDTO {
  profile: {
    id?: string;
    profileType: "VENDEUR" | "PROFESSIONAL" | "FORMATEUR" | "AMBASSADOR";
    status?: string;
    displayName?: string;
    companyOrBoutiqueName?: string;
    academyName?: string;
    professionOrCategory?: string;
    bioOrDescription?: string;
    region?: string;
    address?: string;
  };
  subscription: {
    planId: string;
    planName: string;
    billingCycle?: string;
    priceFCFA?: number;
    paymentMethod?: string;
    status?: string;
    trialEndsAt?: string;
    expiresAt?: string;
    features?: string[];
  };
}

/** Résultat de POST /api/upload. */
export interface UploadResultDTO {
  secure_url: string;
  public_id: string;
  format: string;
  bytes: number;
  original_filename: string;
  resource_type: string;
  /** Mode démo : faux si l'URL n'est valable que jusqu'au rechargement. */
  persisted?: boolean;
}
