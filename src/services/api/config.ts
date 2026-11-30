/**
 * Mode de fonctionnement de la couche API.
 *
 * - "mock" (par défaut) : aucun backend requis. Un faux serveur tourne dans le navigateur
 *   (`transport/mock/`), avec des données de démonstration persistées dans le localStorage.
 * - "http" : les appels partent vers le vrai backend (`/api/*`, futur serveur Rust).
 *
 * Réglé par `NEXT_PUBLIC_API_MODE` (lu au démarrage de Next : redémarrer le serveur après changement).
 */
export type ApiMode = "mock" | "http";

export const API_MODE: ApiMode = process.env.NEXT_PUBLIC_API_MODE === "http" ? "http" : "mock";

/** Vrai quand le site tourne sur le faux serveur (mode démo). */
export const IS_MOCK_API = API_MODE === "mock";

/** Latence simulée du faux serveur (ms) : réaliste sans ralentir les tests. */
export const MOCK_LATENCY_MS = { min: 150, max: 300 } as const;

/** Délai maximal d'une requête HTTP avant abandon (ms). */
export const HTTP_TIMEOUT_MS = 15_000;
