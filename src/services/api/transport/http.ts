/**
 * Transport HTTP réel : `fetch` vers `/api/*`. La session est portée UNIQUEMENT par les cookies httpOnly du serveur
 * (`sat_session`, `sat_consultation`), renvoyés par le navigateur grâce à `credentials: "include"` : aucun jeton
 * n'est lu, gardé ni envoyé par le JavaScript (pas d'en-tête `Authorization`).
 * Protection CSRF côté serveur : toute méthode autre que GET dont l'en-tête `Origin` n'est pas autorisé est refusée
 * (403 « Origine de la requête non autorisée. ») ; le navigateur pose cet en-tête lui-même.
 * L'adresse du service est choisie selon le domaine de la route (voir ../contexts.ts) : un seul backend aujourd'hui,
 * un service par domaine demain.
 */
import { HTTP_TIMEOUT_MS } from "../config";
import { serviceBaseUrl } from "../contexts";
import { buildUrl, toApiResult, type ApiRequest, type ApiResult, type Transport } from "./types";

/** `fetch` avec les cookies de session (`credentials: "include"`), sans cache pour les GET, délai max 15 s. */
async function httpFetch(input: RequestInfo | URL, init?: RequestInit, timeoutMs = HTTP_TIMEOUT_MS): Promise<Response> {
  const timeoutController = init?.signal ? undefined : new AbortController();
  const timeoutId = timeoutController ? setTimeout(() => timeoutController.abort(), timeoutMs) : undefined;
  const method = (init?.method || "GET").toUpperCase();

  try {
    return await fetch(input, {
      ...init,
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
  async request<T>(req: ApiRequest): Promise<ApiResult<T>> {
    const headers: Record<string, string> = { ...(req.headers || {}) };
    if (req.body !== undefined) headers["Content-Type"] = "application/json";
    try {
      // Chaque domaine peut avoir son propre service (NEXT_PUBLIC_API_URL_<DOMAINE>) ; par défaut, même origine.
      const response = await httpFetch(
        serviceBaseUrl(req.path) + buildUrl(req.path, req.query),
        {
          method: req.method,
          headers,
          body: req.body !== undefined ? JSON.stringify(req.body) : undefined,
          signal: req.signal,
        },
        req.timeoutMs,
      );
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
};
