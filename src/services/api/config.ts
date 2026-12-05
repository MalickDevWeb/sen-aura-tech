/**
 * Réglages de la couche API. Le site parle toujours au vrai backend (`/api/*`, relayé par Next vers le serveur
 * Rust : voir `next.config.ts`).
 */

/** Délai maximal d'une requête HTTP avant abandon (ms). */
export const HTTP_TIMEOUT_MS = 15_000;
