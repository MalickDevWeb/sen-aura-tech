/**
 * Transport HTTP réel : `fetch` vers `/api/*` avec le jeton en mémoire (en-tête Bearer)
 * et le cookie de session httpOnly du serveur. L'adresse du service est choisie selon le domaine de la route
 * (voir ../contexts.ts) : un seul backend aujourd'hui, un service par domaine demain.
 */
import { HTTP_TIMEOUT_MS } from "../config";
import { getAuthToken } from "./token";
import { serviceBaseUrl } from "../contexts";
import { buildUrl, toApiResult, type ApiRequest, type ApiResult, type Transport } from "./types";

/** `fetch` authentifié : ajoute `Authorization: Bearer <jeton>`, désactive le cache des GET, délai max 15 s. */
export async function httpFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const timeoutController = init?.signal ? undefined : new AbortController();
  const timeoutId = timeoutController ? setTimeout(() => timeoutController.abort(), HTTP_TIMEOUT_MS) : undefined;
  const method = (init?.method || "GET").toUpperCase();

  const headers = init?.headers ? new Headers(init.headers) : new Headers();
  const token = getAuthToken();
  if (token && !headers.has("Authorization")) headers.set("Authorization", `Bearer ${token}`);

  try {
    return await fetch(input, {
      ...init,
      headers,
      credentials: init?.credentials || "include",
      cache: init?.cache || (method === "GET" ? "no-store" : undefined),
      signal: init?.signal || timeoutController?.signal,
    });
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}

async function readBody(response: Response): Promise<any> {
  const contentType = response.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) {
    return response.ok
      ? null
      : { success: false, error: "Le service est momentanément indisponible. Réessayez dans quelques instants." };
  }
  return response.json().catch(() => null);
}

export const httpTransport: Transport = {
  kind: "http",

  async request<T>(req: ApiRequest): Promise<ApiResult<T>> {
    const headers: Record<string, string> = { ...(req.headers || {}) };
    if (req.body !== undefined) headers["Content-Type"] = "application/json";
    try {
      // Chaque domaine peut avoir son propre service (NEXT_PUBLIC_API_URL_<DOMAINE>) ; par défaut, même origine.
      const response = await httpFetch(serviceBaseUrl(req.path) + buildUrl(req.path, req.query), {
        method: req.method,
        headers,
        body: req.body !== undefined ? JSON.stringify(req.body) : undefined,
        signal: req.signal,
      });
      return toApiResult<T>(response.status, await readBody(response));
    } catch (err: any) {
      const aborted = err?.name === "AbortError";
      return {
        ok: false,
        status: 0,
        data: null,
        error: aborted
          ? "Le serveur met trop de temps à répondre. Réessayez."
          : "Serveur injoignable. Vérifiez votre connexion.",
      };
    }
  },

  fetch: httpFetch,
};
