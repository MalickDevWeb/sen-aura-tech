/**
 * Point d'entrée unique vers le réseau : le backend Rust (`/api/*`, relayé par Next vers le serveur).
 *
 * - `request(method, path, { body, query, headers })` : utilisé par toutes les fonctions de `endpoints/`.
 * - `slowRetry` (lectures publiques du catalogue) : un second essai plus patient si le serveur n'a pas répondu.
 */
import { SLOW_RETRY_TIMEOUT_MS } from "../config";
import { httpTransport } from "./http";
import type { ApiRequestOptions, ApiResult, HttpMethod } from "./types";
import { getSessionContext, sessionScope, setSessionContext } from "./session-context";
import { forgetIdempotencyKey, idempotencyKeyFor, isIdempotentRoute, shouldForgetKey } from "./idempotence";
import { sharedGet } from "./single-flight";

export async function request<T = any>(
  method: HttpMethod,
  path: string,
  options: ApiRequestOptions = {},
): Promise<ApiResult<T>> {
  const res = await send<T>(method, path, options);
  // Lecture publique restée sans réponse : un seul nouvel essai, plus patient (serveur en train de se réveiller)
  if (options.slowRetry && method === "GET" && isUnanswered(res.status)) {
    return send<T>(method, path, { ...options, slowRetry: false, timeoutMs: SLOW_RETRY_TIMEOUT_MS });
  }
  return res;
}

/** Délai dépassé, serveur injoignable, ou passerelle sans réponse du serveur. */
const isUnanswered = (status: number) => status === 0 || status === 502 || status === 503 || status === 504;

async function send<T>(method: HttpMethod, path: string, options: ApiRequestOptions): Promise<ApiResult<T>> {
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
  if (res.status === 401) notifySessionExpired(path);
  if (shouldForgetKey(res.status) && !options.idempotencyKey && isIdempotentRoute(method, path)) {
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

/** Routes de connexion : leur 401 est une réponse normale (PIN faux, aucune session), pas une session expirée. */
const AUTH_ROUTE = /^\/api\/(auth\/|v1\/identite\/(sessions|connexion))/;

/**
 * Session expirée en cours de route : une route protégée répond 401 alors que l'onglet se croyait connecté.
 * Prévenu UNE seule fois (la session connue du transport repasse à « anonyme ») ; la coque rouvre la connexion
 * sur la page (`useSessionExpiry`), sans perdre la saisie.
 */
function notifySessionExpired(path: string): void {
  if (typeof window === "undefined" || AUTH_ROUTE.test(path) || !getSessionContext().accountId) return;
  setSessionContext(null);
  window.dispatchEvent(new CustomEvent("sat:session-expired"));
}
