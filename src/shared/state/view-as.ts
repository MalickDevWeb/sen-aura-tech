/**
 * Session « Voir comme » (domaine identité) : types, événements et persistance dans l'onglet.
 * Sorti de store.ts ; store.ts réexporte ces noms pour les écrans existants.
 */
import type { UserRole } from "@/services/api/contract/types";

/** Consultation « Voir comme » en cours (affichée par le bandeau du DashboardLayout). */
export interface ViewAsState {
  targetId: string;
  targetName: string;
  targetRole: UserRole;
  /** ISO : fin de validité de la consultation (cookie `sat_consultation`, 15 min). */
  expiresAt: string;
  startedAt: string;
}

/** Événements publiés sur l'event-bus par la session « Voir comme ». */
export const VIEW_AS_EVENTS = {
  /** `ViewAsState | null` */
  CHANGED: "VIEW_AS_CHANGED",
  /** Écriture refusée en mode consultation : `{ message }` (aussi diffusé en `window` « sat:read-only-blocked »). */
  BLOCKED: "READ_ONLY_BLOCKED",
} as const;

export const READ_ONLY_MESSAGE = "Mode consultation : lecture seule, aucune modification n'est possible.";

/**
 * Repères d'affichage de la consultation pour l'onglet (début, point de retour). La consultation elle-même vit dans
 * le cookie httpOnly `sat_consultation` du serveur et se relit par `GET /api/auth/session` : rien de secret ici.
 */
const VIEW_AS_STORAGE_KEY = "sat_view_as_v2";
/** Ancienne forme (contenait un jeton de consultation) : effacée à la première lecture. */
const LEGACY_VIEW_AS_KEY = "sat_view_as_v1";
/** Où l'admin se trouvait avant la consultation (onglet admin, défilement) : « Quitter » l'y ramène. */
export interface AdminReturnPoint {
  tab?: string;
  scrollY: number;
}

export interface StoredViewAs {
  /** Compte consulté (les repères ne valent que pour cette consultation). */
  targetId: string;
  startedAt: string;
  /** Fin de la consultation : au-delà, les repères sont oubliés. */
  expiresAt: string;
  returnTo?: AdminReturnPoint;
}

export function readStoredViewAs(): StoredViewAs | null {
  try {
    if (typeof window === "undefined") return null;
    window.sessionStorage.removeItem(LEGACY_VIEW_AS_KEY);
    const raw = window.sessionStorage.getItem(VIEW_AS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredViewAs;
    if (!parsed?.targetId || !parsed.startedAt || !(Date.parse(parsed.expiresAt) > Date.now())) {
      window.sessionStorage.removeItem(VIEW_AS_STORAGE_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function writeStoredViewAs(value: StoredViewAs | null): void {
  try {
    if (typeof window === "undefined") return;
    if (value) window.sessionStorage.setItem(VIEW_AS_STORAGE_KEY, JSON.stringify(value));
    else window.sessionStorage.removeItem(VIEW_AS_STORAGE_KEY);
  } catch {
    // stockage indisponible : la consultation reste en mémoire jusqu'au rechargement
  }
}
