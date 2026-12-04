/**
 * Espace « Équipe » : un membre de l'équipe (au moins une délégation ACTIVE) ouvre, à côté de son espace habituel,
 * la console d'administration réduite à ses droits. Le choix est mémorisé pour l'onglet du navigateur et effacé à
 * la déconnexion. Côté serveur rien ne change : chaque route revérifie la permission (garde centrale).
 */
import { useSyncExternalStore } from "react";
import { eventBus, EVENTS } from "./event-bus";

const KEY = "sat-team-space";
export const TEAM_SPACE_EVENT = "TEAM_SPACE_CHANGED";

function read(): boolean {
  try {
    return typeof window !== "undefined" && window.sessionStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

export function setTeamSpace(on: boolean): void {
  try {
    if (on) window.sessionStorage.setItem(KEY, "1");
    else window.sessionStorage.removeItem(KEY);
  } catch {
    /* stockage indisponible : le choix vaut pour la page en cours */
  }
  eventBus.publish(TEAM_SPACE_EVENT, on);
}

if (typeof window !== "undefined") eventBus.subscribe(EVENTS.USER_LOGGED_OUT, () => setTeamSpace(false));

const subscribe = (cb: () => void) => eventBus.subscribe(TEAM_SPACE_EVENT, cb);

/** L'utilisateur a-t-il ouvert l'espace « Équipe » ? */
export function useTeamSpace(): boolean {
  return useSyncExternalStore(subscribe, read, () => false);
}
