/** Socle du store : session (connexion, restauration, déconnexion) et données chargées — aucun jeton côté navigateur. */
// Point d'entrée : le code est rangé dans ./session-store/
export type { AdminAside } from "./session-store/types";
export { SessionStore } from "./session-store/SessionStore";
