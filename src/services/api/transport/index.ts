/**
 * Point d'entrée unique vers le réseau : le backend Rust (`/api/*`, relayé par Next vers le serveur).
 *
 * - `request(method, path, { body, query, headers })` : utilisé par toutes les fonctions de `endpoints/`.
 */
import { httpTransport } from "./http";
import type { ApiRequestOptions, ApiResult, HttpMethod } from "./types";
import { getSessionContext, sessionScope } from "./session-context";
import { forgetIdempotencyKey, idempotencyKeyFor, isIdempotentRoute } from "./idempotence";
import { sharedGet } from "./single-flight";

export async function request<T = any>(
  method: HttpMethod,
  path: string,
  options: ApiRequestOptions = {},
): Promise<ApiResult<T>> {
  let res: ApiResult<T>;
  try {
    const req = { method, path, ...options, headers: withIdempotencyKey(method, path, options) };
    // Deux lectures identiques simultanées n'envoient qu'une requête (voir single-flight.ts).
    res = await sharedGet<T>(req, sessionScope(), () => httpTransport.request<T>(req));
  } catch {
    // Appel impossible : un résultat d'échec, jamais une promesse rejetée
    // (sinon les boutons resteraient bloqués sur « chargement »). Nouvel essai au prochain appel.
    return { ok: false, status: 0, data: null, error: "Le service ne répond pas. Réessayez dans un instant." };
  }
  if (res.status === 403) notifyReadOnlyBlocked(res.error);
  if (res.status >= 400 && res.status < 500 && !options.idempotencyKey && isIdempotentRoute(method, path)) {
    forgetIdempotencyKey(method, path, options.body, sessionScope());
  }
  return res;
}

/** Ajoute `Idempotency-Key` sur les routes qui créent une commande, un paiement, un retrait ou un abonnement. */
function withIdempotencyKey(method: HttpMethod, path: string, options: ApiRequestOptions): Record<string, string> {
  const headers = { ...(options.headers || {}) };
  if (Object.keys(headers).some((k) => k.toLowerCase() === "idempotency-key")) return headers;
  if (options.idempotencyKey) headers["Idempotency-Key"] = options.idempotencyKey;
  else if (isIdempotentRoute(method, path)) {
    headers["Idempotency-Key"] = idempotencyKeyFor(method, path, options.body, sessionScope());
  }
  return headers;
}

/**
 * Écriture refusée pendant une consultation « Voir comme » (session en lecture seule) : on prévient
 * le bandeau du tableau de bord, qui affiche le refus quel que soit l'écran.
 */
function notifyReadOnlyBlocked(message?: string | null): void {
  if (typeof window === "undefined") return;
  if (!getSessionContext().readOnly) return;
  window.dispatchEvent(
    new CustomEvent("sat:read-only-blocked", { detail: { message: message || "Mode consultation : lecture seule." } }),
  );
}
