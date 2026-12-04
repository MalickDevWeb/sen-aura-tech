/**
 * Routeur du faux serveur : table (MÉTHODE, motif de chemin) → handler.
 * Applique les mêmes règles transverses que la future API :
 * - `auth: "public" | "user" | rôles[]` → 401 sans session valide, 403 si le rôle ne convient pas
 *   (l'ADMIN passe partout ; un membre de l'équipe passe s'il détient la permission déclarée : equipe/guard.ts) ;
 * - session : cookies httpOnly simulés (./session.ts) — `sat_consultation` valable d'abord, sinon `sat_session` ;
 *   l'en-tête `Authorization` est ignoré (le navigateur ne détient aucun jeton) ;
 * - consultation « Voir comme » (`readOnly`) → toute écriture refusée en 403 ;
 * - route inconnue → 404 ;
 * - latence simulée.
 */
import { MOCK_LATENCY_MS } from "../../config";
import type { UserRole } from "../../contract/types";
import type { HttpMethod } from "../types";
import { commit, db, type MockDbData, type MockUser } from "./db";
import { checkAccess, filterByRegion, stampAudit, type TeamGrant } from "./handlers/equipe/guard";
import { currentSession, type MockSessionClaims } from "./session";
import { rememberIdempotent, replayIdempotent } from "./idempotence";
import { compile } from "./route-pattern";

export type RouteAuth = "public" | "user" | UserRole[];

export interface MockContext {
  method: HttpMethod;
  path: string;
  params: Record<string, string>;
  query: URLSearchParams;
  body: any;
  headers: Record<string, string>;
  /** Session lue dans les cookies simulés (`sat_consultation` valable, sinon `sat_session`). */
  session: MockSessionClaims | null;
  /** Utilisateur de la session (null si anonyme). */
  user: MockUser | null;
  db: MockDbData;
  /** Membre de l'équipe autorisé par une permission (null : admin, rôle de la route ou route publique). */
  team?: TeamGrant | null;
}

export interface MockResponse {
  status?: number;
  body: any;
}

export type MockHandler = (ctx: MockContext) => MockResponse | Promise<MockResponse>;

export interface MockRoute {
  method: HttpMethod;
  /** Motif Express-like : `/api/profiles/:id/switch`. */
  path: string;
  auth: RouteAuth;
  handler: MockHandler;
  /** Autorisé même pendant une consultation en lecture seule (ex. déconnexion). */
  allowReadOnly?: boolean;
}

export interface MockIncomingRequest {
  method: HttpMethod;
  url: string;
  body?: any;
  headers?: Record<string, string>;
}

/* ---------------- Helpers de réponse ---------------- */

export const ok = (body: Record<string, any> = {}, status = 200): MockResponse => ({
  status,
  body: { success: true, ...body },
});
export const fail = (status: number, error: string, extra: Record<string, any> = {}): MockResponse => ({
  status,
  body: { success: false, error, ...extra },
});

/* ---------------- Table des routes ---------------- */

interface CompiledRoute extends MockRoute {
  regex: RegExp;
  keys: string[];
}

const routes: CompiledRoute[] = [];

export function registerRoutes(list: MockRoute[]): void {
  for (const route of list) routes.push({ ...route, ...compile(route.path) });
}

/** Routes enregistrées (pour diagnostic / documentation). */
export function listMockRoutes(): { method: HttpMethod; path: string; auth: RouteAuth }[] {
  return routes.map(({ method, path, auth }) => ({ method, path, auth }));
}

function delay(): Promise<void> {
  const ms = MOCK_LATENCY_MS.min + Math.random() * (MOCK_LATENCY_MS.max - MOCK_LATENCY_MS.min);
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function lowerHeaders(headers?: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(headers || {})) out[k.toLowerCase()] = v;
  return out;
}

const warnedMissing = new Set<string>();

export async function dispatch(req: MockIncomingRequest): Promise<MockResponse> {
  await delay();
  const url = new URL(req.url, "http://mock.local");
  const path = url.pathname;
  const method = req.method;
  const headers = lowerHeaders(req.headers);

  const pathMatches = routes.map((route) => ({ route, match: route.regex.exec(path) })).filter((m) => m.match);
  const found = pathMatches.find((m) => m.route.method === method);

  if (!found) {
    const key = `${method} ${path}`;
    if (!warnedMissing.has(key)) {
      warnedMissing.add(key);
      console.info(`[mode démo] Route non simulée : ${key} (à ajouter dans services/api/transport/mock/handlers)`);
    }
    return pathMatches.length
      ? fail(405, `Méthode ${method} non autorisée sur ${path}.`)
      : fail(404, `Service indisponible en mode démo : ${method} ${path}.`);
  }

  const { route, match } = found;
  const params: Record<string, string> = {};
  route.keys.forEach((key, i) => {
    const value = match![i + 1];
    if (value !== undefined && value !== "") params[key] = decodeURIComponent(value);
  });

  // Session : cookies simulés uniquement (compte supprimé, suspendu ou sessions révoquées → aucune session).
  const session = currentSession()?.claims ?? null;
  const data = db();
  const user = (session && data.users.find((u) => u.id === session.sub && !u.anonymizedAt)) || null;

  let body = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      // corps non JSON : laissé tel quel
    }
  }

  if (route.auth !== "public" && (!session || !user))
    return fail(401, "Session expirée ou absente. Veuillez vous reconnecter.");
  // Garde centrale : rôle de la route, sinon permission d'équipe déclarée par le contrat (handlers/equipe/guard.ts).
  const access =
    session && user
      ? checkAccess({
          method,
          routePath: route.path,
          auth: route.auth,
          session,
          user,
          db: data,
          params,
          body: body ?? {},
        })
      : { grant: null };
  if ("deny" in access) return access.deny;
  const { grant } = access;
  if (session?.readOnly && method !== "GET" && !route.allowReadOnly) {
    return fail(403, "Mode consultation : lecture seule, aucune modification n'est possible.");
  }

  const idem = { key: headers["idempotency-key"], method, path, body: body ?? {}, account: user?.id || "anonyme" };
  const replay = replayIdempotent(idem);
  if (replay) return replay;

  try {
    const auditHead = data.auditLog[0];
    let response = await route.handler({
      method,
      path,
      params,
      query: url.searchParams,
      body: body ?? {},
      headers,
      // Membre autorisé par une permission : vu comme l'admin sur cette route seulement.
      session: grant && session ? { ...session, role: "ADMIN" } : session,
      user,
      db: data,
      team: grant,
    });
    if (grant && user && stampAudit(data, auditHead, user.id, grant.roleName)) commit();
    if (grant?.regions && method === "GET") response = filterByRegion(response, grant.regions);
    rememberIdempotent(idem, response);
    return response;
  } catch (err) {
    console.error(`[mode démo] Erreur dans ${method} ${route.path} :`, err);
    return fail(500, "Erreur interne du serveur simulé.");
  }
}
