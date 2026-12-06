/**
 * Types du transport HTTP vers le backend.
 * Chaque fonction de `endpoints/` passe par `request()` et reçoit un `ApiResult` normalisé.
 */
export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export type QueryValue = string | number | boolean | null | undefined;

export interface ApiRequestOptions {
  /** Corps envoyé en JSON (objet sérialisable). */
  body?: unknown;
  /** Paramètres ajoutés à l'URL (`?cle=valeur`) ; les valeurs vides sont ignorées. */
  query?: Record<string, QueryValue>;
  headers?: Record<string, string>;
  signal?: AbortSignal;
  /** Clé `Idempotency-Key` imposée ; sinon calculée automatiquement sur les routes protégées (voir idempotence.ts). */
  idempotencyKey?: string;
  /** Délai maximal de cet appel (ms) ; par défaut `HTTP_TIMEOUT_MS`. */
  timeoutMs?: number;
  /**
   * Lecture publique (catalogue) : si le serveur ne répond pas (délai, injoignable, 502-504), un second et dernier
   * essai part avec un délai plus long (`SLOW_RETRY_TIMEOUT_MS`) — le temps qu'un serveur en veille se réveille.
   */
  slowRetry?: boolean;
}

export interface ApiRequest extends ApiRequestOptions {
  method: HttpMethod;
  /** Chemin de l'API, toujours en `/api/...`. */
  path: string;
}

/**
 * Résultat normalisé d'un appel.
 * - `ok` : statut 2xx ET corps sans `success: false`.
 * - `status` : code HTTP (0 = serveur injoignable / délai dépassé).
 * - `data` : corps JSON tel que renvoyé par le serveur (null si illisible).
 * - `error` : message lisible en français quand `ok` est faux.
 */
export interface ApiResult<T = unknown> {
  ok: boolean;
  status: number;
  data: T | null;
  error: string | null;
}

export interface Transport {
  request<T = unknown>(req: ApiRequest): Promise<ApiResult<T>>;
}

/** Construit `/api/x?a=1&b=2` à partir d'un chemin et de paramètres. */
export function buildUrl(path: string, query?: Record<string, QueryValue>): string {
  if (!query) return path;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === "") continue;
    params.append(key, String(value));
  }
  const qs = params.toString();
  if (!qs) return path;
  return `${path}${path.includes("?") ? "&" : "?"}${qs}`;
}

/** Transforme un corps JSON + statut en résultat normalisé (même règle pour les deux transports). */
export function toApiResult<T>(status: number, body: any): ApiResult<T> {
  const ok = status >= 200 && status < 300 && !(body && typeof body === "object" && body.success === false);
  const error = ok
    ? null
    : (body && typeof body === "object" && (body.error || body.message)) ||
      (status === 0 ? "Serveur injoignable. Vérifiez votre connexion." : `Le serveur a répondu ${status}.`);
  return { ok, status, data: (body ?? null) as T | null, error: error ? String(error) : null };
}
