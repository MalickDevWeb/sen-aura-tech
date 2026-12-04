/**
 * Faux serveur du mode démo (NEXT_PUBLIC_API_MODE=mock).
 * Chargé à la demande par `transport/index.ts`. Chaque domaine ajoute ses routes dans `handlers/`
 * puis les enregistre ici.
 *
 * Session « httpOnly pur », comme le vrai serveur : l'appelant est identifié par les cookies simulés du pot
 * (./cookie-jar.ts), jamais par un jeton envoyé par le navigateur.
 */
import { toApiResult, buildUrl, type ApiRequest, type ApiResult, type HttpMethod, type Transport } from "../types";
import { db, resetMockDb } from "./db";
import { dispatch, listMockRoutes, registerRoutes } from "./router";
import { clearCookieJar } from "./cookie-jar";
import { authRoutes } from "./handlers/auth";
import { profileRoutes } from "./handlers/profiles";
import { configRoutes } from "./handlers/config";
import { catalogRoutes } from "./handlers/catalog";
import { mediaRoutes } from "./handlers/media";
import { identiteV1Routes } from "./handlers/identite-v1";
import { equipeRoutes } from "./handlers/equipe";
import { quotesRoutes } from "./handlers/quotes";
import { shopRoutes } from "./handlers/shop";
import { academyRoutes } from "./handlers/academy";
import { workspaceRoutes } from "./handlers/workspace";
import { ambassadorsRoutes } from "./handlers/ambassadors";
import { adminRoutes } from "./handlers/admin";
import { reviewsRoutes } from "./handlers/reviews";
import { classroomRoutes } from "./handlers/classroom";
import { paymentsRoutes } from "./handlers/payments";
import { documentsV1Routes } from "./handlers/documents";
import { abonnementsRoutes } from "./handlers/abonnements";
import { baremesRoutes } from "./handlers/baremes";
import { recrutementRoutes } from "./handlers/recrutement";
import { siteVisualRoutes } from "./handlers/site-visuals";

registerRoutes([...authRoutes, ...profileRoutes, ...configRoutes, ...catalogRoutes, ...mediaRoutes]);
registerRoutes([...identiteV1Routes, ...equipeRoutes]);
// Domaines (un fichier par domaine, voir handlers/<domaine>.ts)
registerRoutes([
  ...quotesRoutes,
  ...shopRoutes,
  ...academyRoutes,
  ...workspaceRoutes,
  ...ambassadorsRoutes,
  ...adminRoutes,
  ...reviewsRoutes,
  ...classroomRoutes,
  ...paymentsRoutes,
  ...documentsV1Routes,
  ...abonnementsRoutes,
  ...baremesRoutes,
  ...recrutementRoutes,
  ...siteVisualRoutes,
]);

function headersToRecord(headers?: HeadersInit): Record<string, string> {
  const out: Record<string, string> = {};
  if (!headers) return out;
  new Headers(headers).forEach((value, key) => {
    out[key] = value;
  });
  return out;
}

export const mockTransport: Transport = {
  kind: "mock",

  async request<T>(req: ApiRequest): Promise<ApiResult<T>> {
    const res = await dispatch({
      method: req.method,
      url: buildUrl(req.path, req.query),
      body: req.body,
      headers: req.headers || {},
    });
    return toApiResult<T>(res.status ?? 200, res.body);
  },

  async fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
    const isRequest = typeof Request !== "undefined" && input instanceof Request;
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : (input as Request).url;
    const method = (
      (init?.method || (isRequest ? (input as Request).method : "GET")) as string
    ).toUpperCase() as HttpMethod;
    let body: any = init?.body;
    if (body === undefined && isRequest && method !== "GET") body = await (input as Request).text();
    if (body !== undefined && typeof body !== "string") {
      // FormData / Blob : non pris en charge par le faux serveur (les envois passent par JSON).
      body = undefined;
    }
    const res = await dispatch({
      method,
      url,
      body,
      headers: headersToRecord(init?.headers || (isRequest ? (input as Request).headers : undefined)),
    });
    return new Response(JSON.stringify(res.body ?? null), {
      status: res.status ?? 200,
      headers: { "Content-Type": "application/json", "X-Sat-Mock": "1" },
    });
  },
};

/** Remet les données de démonstration à zéro et ferme la session simulée. */
export function resetDemo(): void {
  resetMockDb();
  clearCookieJar();
}

/** Outils de test exposés dans la console (`window.__satMock`). */
if (typeof window !== "undefined") {
  (window as any).__satMock = {
    reset: () => {
      resetDemo();
      return "Données de démonstration réinitialisées. Rechargez la page.";
    },
    db,
    routes: listMockRoutes,
  };
}
