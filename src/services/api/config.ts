/**
 * Réglages de la couche API. Le site parle toujours au vrai backend (`/api/*`, relayé par Next vers le serveur
 * Rust : voir `next.config.ts`).
 */

/** Délai maximal d'une requête HTTP avant abandon (ms). */
export const HTTP_TIMEOUT_MS = 15_000;

/** Délai du second essai d'une lecture publique (`slowRetry`) : un serveur en veille met 30 à 60 s à repartir. */
export const SLOW_RETRY_TIMEOUT_MS = 45_000;
