/**
 * Droits d'équipe de la session (GET /api/v1/identite/moi/droits) : lus après la connexion (et la restauration de
 * session), relus au changement d'espace et au « Voir comme », effacés à la déconnexion.
 * Servent seulement à l'AFFICHAGE (espace « Équipe », onglets, boutons) : le serveur revérifie chaque route.
 */
import { useEffect, useSyncExternalStore } from "react";
import type { MyTeamRightsDTO, TeamAction } from "@/services/api/contract/domains/equipe";
import { equipeApi } from "@/services/api/endpoints/equipe";
import { eventBus, EVENTS } from "./event-bus";
import { store } from "./store";

export interface TeamRightsState extends MyTeamRightsDTO {
  /** Réponse du serveur reçue pour la session courante. */
  loaded: boolean;
}

const EMPTY: TeamRightsState = { loaded: false, superAdmin: false, permissions: [], delegations: [] };
const CHANGED = "TEAM_RIGHTS_CHANGED";

let state: TeamRightsState = EMPTY;
let generation = 0;
let pending: Promise<void> | null = null;

function set(next: TeamRightsState) {
  state = next;
  eventBus.publish(CHANGED, next);
}

/** Relit les droits auprès du serveur (sans session : droits vides). */
export function reloadTeamRights(): Promise<void> {
  const gen = ++generation;
  if (!store.isLoggedIn) {
    set(EMPTY);
    return Promise.resolve();
  }
  pending = equipeApi.myRights().then((res) => {
    if (gen !== generation) return; // une session plus récente a déjà demandé ses droits
    pending = null;
    set(res.ok && res.data ? { loaded: true, ...res.data } : { ...EMPTY, loaded: true });
  });
  return pending;
}

if (typeof window !== "undefined") {
  eventBus.subscribe(EVENTS.USER_LOGGED_IN, () => void reloadTeamRights());
  eventBus.subscribe(EVENTS.ROLE_CHANGED, () => void reloadTeamRights());
  eventBus.subscribe("VIEW_AS_CHANGED", () => void reloadTeamRights());
  eventBus.subscribe(EVENTS.USER_LOGGED_OUT, () => {
    generation++;
    set(EMPTY);
  });
}

/** Le compte a-t-il l'action sur la ressource ? (ADMIN : toujours) */
export function canDo(rights: MyTeamRightsDTO, resource: string, action: TeamAction): boolean {
  return rights.superAdmin || rights.permissions.some((p) => p.resource === resource && p.actions.includes(action));
}

/** Au moins une délégation ACTIVE : l'espace « Équipe » est proposé. */
export const hasTeamSpace = (rights: MyTeamRightsDTO) =>
  !rights.superAdmin && rights.delegations.some((d) => d.status === "ACTIVE");

/** Lecture ponctuelle (hors React). */
export const getTeamRights = (): TeamRightsState => state;

const subscribe = (cb: () => void) => eventBus.subscribe(CHANGED, cb);

/** Droits de la session, à jour (premier rendu : vides, chargés ensuite côté navigateur). */
export function useTeamRights(): TeamRightsState {
  const rights = useSyncExternalStore(subscribe, getTeamRights, () => EMPTY);
  useEffect(() => {
    if (!getTeamRights().loaded && store.isLoggedIn && !pending) void reloadTeamRights();
  }, []);
  return rights;
}

/**
 * Bouton ou section à afficher ? Vrai pour l'ADMIN (même avant la réponse du serveur), sinon selon les droits.
 * Masquer ne protège rien : le serveur refuse de toute façon (403).
 */
export function useCan(resource: string, action: TeamAction): boolean {
  const rights = useTeamRights();
  return isSuperAdminSession() || canDo(rights, resource, action);
}

const isSuperAdminSession = () => store.isLoggedIn && store.currentUser.role === "ADMIN" && !store.readOnlySession;

/** Action sans permission d'équipe (réservée au super-administrateur) : à afficher ? */
export function useIsSuperAdmin(): boolean {
  useTeamRights();
  return isSuperAdminSession();
}
