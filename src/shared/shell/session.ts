/**
 * Contrat « session » entre la coque de l'application et les modules.
 * Un module lit la session avec `useSession()` (re-rendu automatique à la connexion, au changement
 * d'espace, au « Voir comme ») et agit avec `sessionActions` : il ne connaît jamais le store.
 * Demain, un module sorti dans sa propre application n'aura qu'à fournir ce même contrat.
 */
import { useSyncExternalStore } from "react";
import type { UserDTO, UserRole } from "@/services/api/contract/types";
import { store } from "@/shared/state/store";
import type { ViewAsState } from "@/shared/state/view-as";
import { emit, onAny, type AppEventName } from "./events";

export interface SessionSnapshot {
  isLoggedIn: boolean;
  user: UserDTO;
  /** Rôle de l'espace affiché (celui de l'utilisateur consulté en « Voir comme ») */
  role: UserRole;
  /** Consultation par un administrateur : aucune écriture possible */
  readOnly: boolean;
  viewAs: ViewAsState | null;
}

const SESSION_EVENTS: AppEventName[] = [
  "USER_LOGGED_IN",
  "USER_LOGGED_OUT",
  "ROLE_CHANGED",
  "PROFILE_SWITCHED",
  "VIEW_AS_CHANGED",
  "SESSION_UPDATED",
];

let snapshot: SessionSnapshot | null = null;

function read(): SessionSnapshot {
  return {
    isLoggedIn: store.isLoggedIn,
    user: store.currentUser,
    role: store.currentUser.role as UserRole,
    readOnly: store.readOnlySession,
    viewAs: store.viewAs,
  };
}

/** Lecture ponctuelle, toujours à jour (hors React : services, gestionnaires d'événements, rendu simple). */
export function getSession(): SessionSnapshot {
  return read();
}

/** Version stable pour React : même objet tant qu'aucun événement de session n'est passé. */
function sessionForReact(): SessionSnapshot {
  if (!snapshot) snapshot = read();
  return snapshot;
}

// Toujours à jour, même sans composant abonné (l'abonnement est pris au chargement, avant ceux de React)
onAny(SESSION_EVENTS, () => {
  snapshot = null;
});

function subscribe(onChange: () => void): () => void {
  return onAny(SESSION_EVENTS, onChange);
}

const SERVER_SNAPSHOT: SessionSnapshot = {
  isLoggedIn: false,
  user: { id: "", fullName: "", role: "CLIENT" } as UserDTO,
  role: "CLIENT",
  readOnly: false,
  viewAs: null,
};

/** Session courante, à jour à chaque changement. */
export function useSession(): SessionSnapshot {
  return useSyncExternalStore(subscribe, sessionForReact, () => SERVER_SNAPSHOT);
}

/** Actions de session autorisées aux modules. */
export const sessionActions = {
  loginWithPhone: (...args: Parameters<typeof store.loginWithPhone>) => store.loginWithPhone(...args),
  logout: () => store.logout(),
  /**
   * Relit la session que le serveur vient d'ouvrir (compte créé ou connexion faite dans un formulaire) sans changer
   * de page : rien n'envoie vers le tableau de bord, le formulaire en cours reste ouvert. Faux si aucune session.
   */
  reload: () => store.restoreSession(),
  switchRole: (...args: Parameters<typeof store.switchRole>) => store.switchRole(...args),
  switchProfile: (...args: Parameters<typeof store.switchProfile>) => store.switchProfile(...args),
  activateProfile: (...args: Parameters<typeof store.activateProfile>) => store.activateProfile(...args),
  isProfileActive: (...args: Parameters<typeof store.isProfileActive>) => store.isProfileActive(...args),
  isProFreeTrialActive: () => store.isProFreeTrialActive(),
  activateProFreeTrial: (...args: Parameters<typeof store.activateProFreeTrial>) => store.activateProFreeTrial(...args),
  /** Formation ajoutée à la liste « inscrit » de la session (après confirmation du serveur) */
  markEnrolled: (courseId: string) => store.enrollCourse(courseId),
  /** « Mon compte » : nom, e-mail, région (enregistrés par le serveur, puis repris dans la session affichée) */
  updateMyAccount: (...args: Parameters<typeof store.updateMyAccount>) => store.updateMyAccount(...args),
  /** Prévenir les écrans qu'un profil a changé (photo, nom, abonnement…) */
  refresh: () => {
    emit("SESSION_UPDATED", null);
  },
};
