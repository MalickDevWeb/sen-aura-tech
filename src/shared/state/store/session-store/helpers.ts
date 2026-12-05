/** Fonctions pures de la session : utilisateur invité, utilisateur connecté, chargements initiaux. */
import type { UserDTO, UserRole, ProfileType } from "@/services/api/contract/types";
import { buildDefaultUserProfiles } from "@/config/profilesConfig";
import { profilesApi, toUserProfile } from "@/services/api/endpoints/profiles";
import { catalogApi } from "@/services/api/endpoints/catalog";
import { quotesApi } from "@/services/api/endpoints/quotes";
import { shopApi } from "@/services/api/endpoints/shop";
import { eventBus } from "../../event-bus";
import { READ_ONLY_MESSAGE, VIEW_AS_EVENTS } from "../../view-as";

/** Utilisateur « Visiteur / Invité » (avant connexion ou après déconnexion). */
export const createGuestUser = (): UserDTO => ({
  id: "guest",
  fullName: "Visiteur / Invité",
  email: "",
  phone: "",
  role: "CLIENT",
  activeProfile: "CLIENT",
  profiles: buildDefaultUserProfiles({ id: "guest", fullName: "Visiteur / Invité", role: "CLIENT" }),
  region: "Dakar",
  verified: false,
  createdAt: new Date().toISOString(),
});

/** Construit l'utilisateur courant à partir des informations du compte. */
export const buildAccountUser = (
  phone: string,
  fullName: string,
  role: UserRole,
  region: string,
  proStatus?: any,
  trialExpiresAt?: string,
  proApproved?: boolean,
  userId?: string,
  email?: string,
): UserDTO => {
  const isPro = role === "PROFESSIONAL" || role === "FORMATEUR" || role === "VENDEUR";
  const initialProStatus = proStatus || (isPro ? "EN_ATTENTE" : undefined);
  const initialApproved = proApproved !== undefined ? proApproved : !isPro;

  const safeName = fullName || "Utilisateur SEN AURA";
  const user: UserDTO = {
    id: userId || `user-${Date.now().toString().slice(-4)}`,
    fullName: safeName,
    // Jamais d'adresse inventée : vide tant que le compte n'en a pas.
    email: email || "",
    phone: !phone ? "" : phone.startsWith("+221") ? phone : `+221 ${phone}`,
    role: role || "CLIENT",
    activeProfile: (role as ProfileType) || "CLIENT",
    profiles: buildDefaultUserProfiles({ id: userId, fullName, role, region, proStatus, proApproved }),
    region: region || "Dakar",
    verified: true,
    proStatus: initialProStatus,
    proApproved: initialApproved,
    trialExpiresAt: trialExpiresAt,
    proFreeTrialActive: initialProStatus === "ESSAI_GRATUIT",
    createdAt: new Date().toISOString(),
  };
  return user;
};

/**
 * Ajoute à l'utilisateur courant les profils enregistrés côté serveur.
 * `getUser` est relu après la requête : c'est l'utilisateur courant à ce moment-là qui est complété.
 */
export async function mergeServerProfiles(getUser: () => UserDTO): Promise<void> {
  const profilesRes = await profilesApi.list();
  for (const row of profilesRes.data?.profiles || []) {
    const currentUser = getUser();
    currentUser.profiles = {
      ...(currentUser.profiles || {}),
      [row.profile_type]: toUserProfile(row, {
        fullName: currentUser.fullName,
        region: currentUser.region,
      }),
    };
  }
}

/**
 * Catalogue public (si `withCatalog`), plus les lectures réservées à l'admin (domaines devis et boutique).
 * Le catalogue ne dépend pas de la session : il est lu une fois au démarrage, pas à chaque relecture de session.
 */
export const fetchInitialData = (isAdmin: boolean, withCatalog: boolean) =>
  Promise.all([
    withCatalog ? catalogApi.listProducts() : null,
    withCatalog ? catalogApi.listCourses() : null,
    withCatalog ? catalogApi.listProviders() : null,
    // Lectures réservées à l'admin (domaines devis et boutique)
    isAdmin ? quotesApi.listAll() : null,
    isAdmin ? shopApi.adminListBookings() : null,
    isAdmin ? shopApi.adminListOrders() : null,
  ]);

/** Publie le refus d'écriture pendant une consultation (bandeau). */
export function publishReadOnlyBlocked(): void {
  eventBus.publish(VIEW_AS_EVENTS.BLOCKED, { message: READ_ONLY_MESSAGE });
  try {
    window.dispatchEvent(
      new CustomEvent("sat:read-only-blocked", { detail: { message: READ_ONLY_MESSAGE, source: "store" } }),
    );
  } catch {
    // hors navigateur
  }
}
