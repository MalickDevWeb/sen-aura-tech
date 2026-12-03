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

/** Lecture ponctuelle (hors React : services, gestionnaires d'événements). */
export function getSession(): SessionSnapshot {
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
  return useSyncExternalStore(subscribe, getSession, () => SERVER_SNAPSHOT);
}

/** Actions de session autorisées aux modules. */
export const sessionActions = {
  loginWithPhone: (...args: Parameters<typeof store.loginWithPhone>) => store.loginWithPhone(...args),
  logout: () => store.logout(),
  switchRole: (...args: Parameters<typeof store.switchRole>) => store.switchRole(...args),
  switchProfile: (...args: Parameters<typeof store.switchProfile>) => store.switchProfile(...args),
  /** Formation ajoutée à la liste « inscrit » de la session (après confirmation du serveur) */
  markEnrolled: (courseId: string) => store.enrollCourse(courseId),
  /** Prévenir les écrans qu'un profil a changé (photo, nom, abonnement…) */
  refresh: () => {
    emit("SESSION_UPDATED", null);
  },
};
