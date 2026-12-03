/** DTO des comptes, profils métier et abonnements. */
export type UserRole = "CLIENT" | "PROFESSIONAL" | "FORMATEUR" | "VENDEUR" | "ADMIN" | "AMBASSADOR";

export type ProAccountStatus = "EN_ATTENTE" | "ESSAI_GRATUIT" | "ACTIF_ABONNE" | "SUSPENDU" | "PENDING" | "ACTIVE";

export type ProfileType = "CLIENT" | "VENDEUR" | "PROFESSIONAL" | "FORMATEUR" | "ADMIN" | "AMBASSADOR";

export interface ProfileSubscriptionDTO {
  profileType: ProfileType;
  planId: string;
  planName: string;
  billingCycle: "MONTHLY" | "YEARLY" | "LIFETIME" | "FREE";
  priceFCFA: number;
  status: "ACTIVE" | "TRIAL" | "EXPIRED" | "PENDING_PAYMENT";
  trialEndsAt?: string;
  expiresAt?: string;
  features: string[];
  autoRenew?: boolean;
  paymentMethod?: "WAVE" | "ORANGE_MONEY" | "FREE_MONEY" | "CARD" | "FREE";
  activatedAt: string;
}

export interface UserProfileDataDTO {
  type: ProfileType;
  active: boolean;
  title: string;
  displayName?: string;
  companyOrBoutiqueName?: string;
  academyName?: string;
  professionOrCategory?: string;
  bioOrDescription?: string;
  region?: string;
  address?: string;
  subscription: ProfileSubscriptionDTO;
  createdAt: string;
}

export interface UserDTO {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: UserRole;
  activeProfile?: ProfileType;
  profiles?: Record<string, UserProfileDataDTO>;
  avatar?: string;
  region: string;
  verified: boolean;
  proStatus?: ProAccountStatus;
  proApproved?: boolean;
  trialExpiresAt?: string;
  proFreeTrialActive?: boolean;
  createdAt: string;
  passwordHash?: string;
}
