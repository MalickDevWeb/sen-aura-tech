/**
 * Ancien point d'accès réseau, conservé pour le code pas encore migré.
 * `authFetch` passe désormais par la couche transport : en mode démo, les appels `/api/...`
 * sont servis par le faux serveur du navigateur.
 */
export { authFetch } from "./transport";
export { setAuthToken, getAuthToken } from "./transport/token";
