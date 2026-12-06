/**
 * Mappeurs du socle « compte » : compte, session (y compris « Voir comme » de l'admin), profils métier
 * et leurs abonnements. Contrat : contract/types.ts (section « Socle »).
 *
 * Les lignes de profil (GET /api/profiles) gardent la forme snake_case du contrat ; un serveur qui écrit
 * ces champs en camelCase est aussi accepté (alias déclarés).
 */
import type {
  AccountDTO,
  ProAccountStatus,
  ProfileRowDTO,
  ProfileSubscriptionDTO,
  ProfileSubscriptionRowDTO,
  ProfileType,
  SessionDTO,
  UserProfileDataDTO,
  UserRole,
} from "../contract/types";
import { f, isRecord, mapper, shape, type Field } from "./core";

/* ---------------- Valeurs fermées (une valeur inconnue devient l'état neutre) ---------------- */

/** Rôle inconnu → CLIENT (le moins de droits). */
export const USER_ROLES: readonly UserRole[] = [
  "CLIENT",
  "PROFESSIONAL",
  "FORMATEUR",
  "VENDEUR",
  "ADMIN",
  "AMBASSADOR",
];
export const PROFILE_TYPES: readonly ProfileType[] = [
  "CLIENT",
  "VENDEUR",
  "PROFESSIONAL",
  "FORMATEUR",
  "ADMIN",
  "AMBASSADOR",
];
const PRO_ACCOUNT_STATUSES: readonly ProAccountStatus[] = [
  "EN_ATTENTE",
  "ESSAI_GRATUIT",
  "ACTIF_ABONNE",
  "SUSPENDU",
  "PENDING",
  "ACTIVE",
];

/** Types de profil métier (lignes de GET /api/profiles). */
export const PROFILE_ROW_TYPES: readonly ProfileRowDTO["profile_type"][] = [
  "VENDEUR",
  "PROFESSIONAL",
  "FORMATEUR",
  "AMBASSADOR",
];
/** Profil de statut illisible → PENDING (jamais un faux « actif »). */
export const PROFILE_ROW_STATUSES: readonly ProfileRowDTO["status"][] = ["ACTIVE", "PENDING", "SUSPENDED"];
/** Abonnement de statut illisible → PENDING_PAYMENT (jamais un faux « payé »). */
export const SUBSCRIPTION_ROW_STATUSES: readonly ProfileSubscriptionRowDTO["status"][] = [
  "ACTIVE",
  "TRIAL",
  "EXPIRED",
  "PENDING_PAYMENT",
  "SUSPENDED",
];
const SUBSCRIPTION_STATUSES: readonly ProfileSubscriptionDTO["status"][] = [
  "ACTIVE",
  "TRIAL",
  "EXPIRED",
  "PENDING_PAYMENT",
];
const BILLING_CYCLES: readonly ProfileSubscriptionDTO["billingCycle"][] = ["MONTHLY", "YEARLY", "LIFETIME", "FREE"];
const SUBSCRIPTION_PAYMENT_METHODS: readonly NonNullable<ProfileSubscriptionDTO["paymentMethod"]>[] = [
  "WAVE",
  "ORANGE_MONEY",
  "FREE_MONEY",
  "CARD",
  "FREE",
];

/**
 * Valeur fermée ou null explicite (ex. `activeProfile: ProfileType | null`) : même lecture que `f.optOneOf`,
 * absente ou inconnue → null.
 */
/* ---------------- Compte et session ---------------- */

export const toAccount = mapper<AccountDTO>({
  id: f.str(),
  phone: f.str(),
  cleanPhone: f.str(),
  email: f.optStr(),
  fullName: f.str().from("name"),
  role: f.oneOf(USER_ROLES, "CLIENT"),
  region: f.str(),
  // Statut pro illisible → absent : les écrans traitent un pro sans statut comme « en attente ».
  proStatus: f.optOneOf(PRO_ACCOUNT_STATUSES),
  proApproved: f.optBool(),
  trialExpiresAt: f.optDate(),
  proFreeTrialActive: f.optBool(),
  createdAt: f.optDate(),
});

/** « Mon compte » (PATCH /api/v1/identite/comptes/moi) : le compte tel qu'enregistré. */
export const toMyAccount = shape({ user: f.obj(toAccount) });

/**
 * Session (GET /api/auth/session ; même forme pour « Voir comme »). Aucun jeton : la session vit dans les cookies
 * httpOnly du serveur. `readOnly` absent ou illisible → false ; `impersonatedBy` et `expiresAt` conservés à l'identique.
 */
export const toSession = mapper<SessionDTO>({
  account: f.obj(toAccount),
  activeProfile: f.orNull(f.optOneOf(PROFILE_TYPES)),
  readOnly: f.bool(),
  impersonatedBy: f.nullableStr(),
  expiresAt: f.date(),
});

/* ---------------- Profils métier : lignes serveur (snake_case) ---------------- */

export const toProfileSubscriptionRow = mapper<ProfileSubscriptionRowDTO>({
  id: f.str(),
  user_profile_id: f.optStr().from("userProfileId"),
  plan_id: f.str().from("planId"),
  plan_name: f.str().from("planName"),
  billing_cycle: f.str("MONTHLY").from("billingCycle"),
  price_fcfa: f.num().from("priceFCFA", "priceFcfa"),
  payment_method: f.optStr().from("paymentMethod"),
  status: f.oneOf(SUBSCRIPTION_ROW_STATUSES, "PENDING_PAYMENT"),
  trial_ends_at: f.optDate().from("trialEndsAt"),
  expires_at: f.optDate().from("expiresAt"),
  features: f.strList(),
  created_at: f.date().from("createdAt"),
});

export const toProfileRow = mapper<ProfileRowDTO>({
  id: f.str(),
  user_id: f.str().from("userId"),
  // Une seule ligne isolée (POST, bascule) : type illisible → PROFESSIONAL ; dans la liste, la ligne est écartée (toProfileList).
  profile_type: f.oneOf(PROFILE_ROW_TYPES, "PROFESSIONAL").from("profileType"),
  status: f.oneOf(PROFILE_ROW_STATUSES, "PENDING"),
  display_name: f.nullableStr().from("displayName"),
  company_name: f.nullableStr().from("companyName", "companyOrBoutiqueName"),
  academy_name: f.nullableStr().from("academyName"),
  profession: f.nullableStr().from("professionOrCategory"),
  bio: f.nullableStr().from("bioOrDescription"),
  region: f.nullableStr(),
  address: f.nullableStr(),
  created_at: f.date().from("createdAt"),
  // Absente des listes et de la bascule (profil archivé exclu) : pas de clé
  archived_at: f.optDate().from("archivedAt"),
  subscriptions: f.list(toProfileSubscriptionRow),
});

const rowType = f.optOneOf(PROFILE_ROW_TYPES).from("profileType");

/**
 * GET /api/profiles. Une ligne d'un type de profil inconnu est écartée : rangée sous un type connu,
 * elle écraserait le vrai profil de ce type dans le compte (profils indexés par type).
 */
export function toProfileList(raw: unknown): { profiles: ProfileRowDTO[] } {
  const rows = isRecord(raw) && Array.isArray(raw.profiles) ? raw.profiles.filter(isRecord) : [];
  return { profiles: rows.filter((row) => rowType.read(row, "profile_type") !== undefined).map(toProfileRow) };
}

/* ---------------- Profils métier : forme de l'interface (camelCase) ---------------- */

export const toProfileSubscription = mapper<ProfileSubscriptionDTO>({
  profileType: f.oneOf(PROFILE_TYPES, "CLIENT"),
  planId: f.str(),
  planName: f.str(),
  billingCycle: f.oneOf(BILLING_CYCLES, "MONTHLY"),
  priceFCFA: f.num(),
  status: f.oneOf(SUBSCRIPTION_STATUSES, "PENDING_PAYMENT"),
  trialEndsAt: f.optDate(),
  expiresAt: f.optDate(),
  features: f.strList(),
  autoRenew: f.optBool(),
  paymentMethod: f.optOneOf(SUBSCRIPTION_PAYMENT_METHODS),
  activatedAt: f.date(),
});

export const toUserProfileData = mapper<UserProfileDataDTO>({
  type: f.oneOf(PROFILE_TYPES, "CLIENT"),
  active: f.bool(),
  title: f.str(),
  displayName: f.optStr(),
  companyOrBoutiqueName: f.optStr(),
  academyName: f.optStr(),
  professionOrCategory: f.optStr(),
  bioOrDescription: f.optStr(),
  region: f.optStr(),
  address: f.optStr(),
  subscription: f.obj(toProfileSubscription),
  createdAt: f.date(),
});

/**
 * Ligne serveur → profil utilisé par l'interface. La ligne repasse d'abord par `toProfileRow`
 * (sans effet sur une ligne déjà mappée) : elle peut venir directement d'une réponse brute.
 * Profil actif = ligne ACTIVE ET dernier abonnement ACTIVE ou TRIAL (AMBASSADOR : la ligne ACTIVE suffit, comme
 * côté serveur) ; un abonnement SUSPENDED est montré EXPIRED.
 */
export function toUserProfile(
  input: ProfileRowDTO,
  fallback: { fullName: string; region: string },
): UserProfileDataDTO {
  const row = toProfileRow(input);
  const latest: ProfileSubscriptionRowDTO | undefined = row.subscriptions[0];
  const status: ProfileSubscriptionDTO["status"] = !latest
    ? "PENDING_PAYMENT"
    : latest.status === "SUSPENDED"
      ? "EXPIRED"
      : latest.status;
  const billingCycle = BILLING_CYCLES.find((c) => c === latest?.billing_cycle.toUpperCase()) ?? "MONTHLY";
  return {
    type: row.profile_type,
    active: row.status === "ACTIVE" && (row.profile_type === "AMBASSADOR" || status === "ACTIVE" || status === "TRIAL"),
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
      billingCycle,
      priceFCFA: latest?.price_fcfa ?? 0,
      status,
      trialEndsAt: latest?.trial_ends_at || undefined,
      expiresAt: latest?.expires_at || undefined,
      features: latest?.features ?? [],
      activatedAt: latest?.created_at || row.created_at,
    },
    createdAt: row.created_at,
  };
}
