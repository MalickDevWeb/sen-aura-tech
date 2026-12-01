/**
 * Espace Partenaire : un compte relié à une fiche partenaire (GET /api/partners/me) ouvre un espace dédié
 * (menu, en-tête « Espace Partenaire »). Le choix est mémorisé pour l'onglet du navigateur et effacé à la déconnexion.
 * Côté serveur rien ne change : l'accès aux données partenaire reste contrôlé par /api/partners/*.
 */
import { useSyncExternalStore } from "react";
import { eventBus, EVENTS } from "./event-bus";

const KEY = "sat-partner-space";
export const PARTNER_SPACE_EVENT = "PARTNER_SPACE_CHANGED";

function read(): boolean {
  try {
    return typeof window !== "undefined" && window.sessionStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

export function setPartnerSpace(on: boolean): void {
  try {
    if (on) window.sessionStorage.setItem(KEY, "1");
    else window.sessionStorage.removeItem(KEY);
  } catch {
    /* stockage indisponible : le choix vaut pour la page en cours */
  }
  eventBus.publish(PARTNER_SPACE_EVENT, on);
}

if (typeof window !== "undefined") eventBus.subscribe(EVENTS.USER_LOGGED_OUT, () => setPartnerSpace(false));

const subscribe = (cb: () => void) => eventBus.subscribe(PARTNER_SPACE_EVENT, cb);

/** L'utilisateur a-t-il choisi l'espace Partenaire ? */
export function usePartnerSpace(): boolean {
  return useSyncExternalStore(subscribe, read, () => false);
}
