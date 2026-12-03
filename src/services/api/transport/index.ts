/**
 * Point d'entrée unique vers le réseau.
 *
 * - `request(method, path, { body, query, headers })` : utilisé par toutes les fonctions de `endpoints/`.
 * - `authFetch(input, init)` : cale de compatibilité pour le code pas encore migré. En mode démo,
 *   toute URL `/api/...` est servie par le faux serveur (jamais le réseau) ; les autres URL partent normalement.
 *
 * Le faux serveur est chargé à la demande (import dynamique) : il n'alourdit pas le premier rendu
 * et n'est jamais téléchargé en mode http.
 */
import { API_MODE } from "../config";
import { httpFetch, httpTransport } from "./http";
import type { ApiRequestOptions, ApiResult, HttpMethod, Transport } from "./types";
import { decodeTokenPayload, getAuthToken } from "./token";
import { forgetIdempotencyKey, idempotencyKeyFor, isIdempotentRoute } from "./idempotence";

let mockTransport: Promise<Transport> | null = null;

function loadMockTransport(): Promise<Transport> {
  if (!mockTransport) mockTransport = import("./mock").then((m) => m.mockTransport);
  return mockTransport;
}

export function getTransport(): Promise<Transport> {
  return API_MODE === "mock" ? loadMockTransport() : Promise.resolve(httpTransport);
}

export async function request<T = any>(
  method: HttpMethod,
  path: string,
  options: ApiRequestOptions = {},
): Promise<ApiResult<T>> {
  let res: ApiResult<T>;
  try {
    const transport = await getTransport();
    res = await transport.request<T>({ method, path, ...options, headers: withIdempotencyKey(method, path, options) });
  } catch {
    // Chargement du faux serveur ou appel impossible : un résultat d'échec, jamais une promesse rejetée
    // (sinon les boutons resteraient bloqués sur « chargement »). Nouvel essai au prochain appel.
    if (API_MODE === "mock") mockTransport = null;
    return { ok: false, status: 0, data: null, error: "Le service ne répond pas. Réessayez dans un instant." };
  }
  if (res.status === 403) notifyReadOnlyBlocked(res.error);
  if (res.status >= 400 && res.status < 500 && !options.idempotencyKey && isIdempotentRoute(method, path)) {
    forgetIdempotencyKey(method, path, options.body, getAuthToken() || "anonyme");
  }
  return res;
}

/** Ajoute `Idempotency-Key` sur les routes qui créent une commande, un paiement, un retrait ou un abonnement. */
function withIdempotencyKey(method: HttpMethod, path: string, options: ApiRequestOptions): Record<string, string> {
  const headers = { ...(options.headers || {}) };
  if (Object.keys(headers).some((k) => k.toLowerCase() === "idempotency-key")) return headers;
  if (options.idempotencyKey) headers["Idempotency-Key"] = options.idempotencyKey;
  else if (isIdempotentRoute(method, path)) {
    headers["Idempotency-Key"] = idempotencyKeyFor(method, path, options.body, getAuthToken() || "anonyme");
  }
  return headers;
}

/**
 * Écriture refusée pendant une consultation « Voir comme » (jeton en lecture seule) : on prévient
 * le bandeau du tableau de bord, qui affiche le refus quel que soit l'écran.
 */
function notifyReadOnlyBlocked(message?: string | null): void {
  if (typeof window === "undefined") return;
  if (!decodeTokenPayload<{ readOnly?: boolean }>(getAuthToken())?.readOnly) return;
  window.dispatchEvent(
    new CustomEvent("sat:read-only-blocked", { detail: { message: message || "Mode consultation : lecture seule." } }),
  );
}

/** Vrai pour `/api/...` (relatif ou sur la même origine). */
function isApiUrl(input: RequestInfo | URL): boolean {
  const raw = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
  if (raw.startsWith("/api/") || raw === "/api") return true;
  if (typeof window === "undefined") return false;
  try {
    const url = new URL(raw, window.location.origin);
    return url.origin === window.location.origin && url.pathname.startsWith("/api/");
  } catch {
    return false;
  }
}

/**
 * Compatibilité : même signature que `fetch`, ajoute le jeton.
 * @deprecated Utiliser les fonctions de `@/services/api/endpoints/*` (migration par domaine en cours).
 */
export async function authFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  if (API_MODE === "mock" && isApiUrl(input)) {
    const transport = await loadMockTransport();
    const res = await transport.fetch(input, init);
    if (res.status === 403) notifyReadOnlyBlocked();
    return res;
  }
  const res = await httpFetch(input, init);
  if (res.status === 403) notifyReadOnlyBlocked();
  return res;
}
