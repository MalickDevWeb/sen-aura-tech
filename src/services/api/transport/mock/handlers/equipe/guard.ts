/**
 * Garde centrale du faux serveur (préfigure la gateway) : rôle de la route, puis permission d'équipe.
 *
 * - L'ADMIN passe partout (super-administrateur).
 * - Une route qui déclare une permission (EndpointSpec.permission, tirée des contrats backend) accepte aussi un
 *   membre qui la détient par une délégation ACTIVE en cours ; ressource réservée → jamais. Le handler le voit
 *   alors comme l'admin SUR CETTE ROUTE (vue « admin : tous » des routes partagées), au titre de son rôle.
 * - Périmètre REGION : une lecture est filtrée (listes dont les éléments portent `region`), une écriture sur un
 *   élément hors région est refusée (403 HorsPerimetre).
 * - Refus d'un membre : 403 « Votre rôle ne permet pas cette action. » ; compte sans délégation : message habituel.
 */
import { isOpenDelegation, sameRegion, type TeamAction } from "@/domains/identite";
import { ENDPOINTS } from "../../../../contract/endpoints";
import { TEAM_MSG } from "../../../../contract/domains/equipe";
import type { HttpMethod } from "../../../types";
import { cleanPhone, type MockDbData, type MockUser } from "../../db";
import type { MockResponse, RouteAuth } from "../../router";
import type { MockSessionClaims } from "../../session";
import { effectiveGrants, regionCapable, teamState } from "./state";

/** Accès accordé à un membre par une permission d'équipe. */
export interface TeamGrant {
  resource: string;
  action: TeamAction;
  /** Rôle (ou rôles) au titre duquel il agit : recopié dans le journal d'audit. */
  roleName: string;
  /** null = périmètre TOUT ; sinon les régions autorisées. */
  regions: string[] | null;
}

const denied = (error: string): MockResponse => ({ status: 403, body: { success: false, error } });
const normalize = (path: string) => path.replace(/:[A-Za-z_]+\??/g, ":p").replace(/\/$/, "");

let table: Map<string, { resource: string; action: TeamAction }> | null = null;
/** Permission déclarée pour (méthode, motif de route du faux serveur). */
export function routePermission(method: HttpMethod, routePath: string) {
  if (!table) {
    table = new Map();
    for (const e of ENDPOINTS) if (e.permission) table.set(`${e.method} ${normalize(e.path)}`, e.permission);
  }
  return table.get(`${method} ${normalize(routePath)}`);
}

type Target = { db: MockDbData; params: Record<string, string>; body: any };
/** Région de l'élément visé par une écriture (ressources acceptant le périmètre REGION). */
/** Compte visé par une route admin des comptes (:id, :userId, :phone ou phone du corps). */
function targetUser({ db, params, body }: Target): MockUser | undefined {
  const phone = params.phone ?? (typeof body?.phone === "string" ? body.phone : undefined);
  const id = params.id ?? params.userId;
  if (id) return db.users.find((u) => u.id === id);
  return phone ? db.users.find((u) => u.cleanPhone === cleanPhone(phone)) : undefined;
}

const REGION_OF: Record<string, (t: Target) => string | null | undefined> = {
  "identite.comptes": (t) => {
    const user = targetUser(t);
    return user ? user.region : typeof t.body?.region === "string" ? t.body.region : undefined;
  },
  "identite.profils": ({ db, params }) => {
    const profile = db.profiles.find((p) => p.id === params.id);
    return profile?.region ?? db.users.find((u) => u.id === profile?.user_id)?.region;
  },
  "prestations.missions": ({ db, params, body }) =>
    db.missions.find((m) => m.id === params.id)?.region ?? (typeof body?.region === "string" ? body.region : undefined),
};

export interface GuardInput extends Target {
  method: HttpMethod;
  routePath: string;
  auth: RouteAuth;
  session: MockSessionClaims;
  user: MockUser;
}

export function checkAccess(input: GuardInput): { deny: MockResponse } | { grant: TeamGrant | null } {
  const { method, routePath, auth, session, user, db } = input;
  if (session.role === "ADMIN" || auth === "public") return { grant: null };
  const roleOk = auth === "user" || auth.includes(session.role);
  const perm = routePermission(method, routePath);
  const lines = perm
    ? effectiveGrants(db, user.id).filter((l) => l.resource === perm.resource && l.action === perm.action)
    : [];
  if (perm && lines.length) {
    const all = lines.some((l) => l.scope.type === "ALL") || !regionCapable(perm.resource);
    const regions = all ? null : lines.map((l) => l.scope.value ?? "");
    const roleName = [...new Set(lines.map((l) => l.roleName))].join(", ");
    // Séparation des pouvoirs : jamais sur un compte ADMIN, jamais pour donner le rôle ADMIN.
    if (method !== "GET" && perm.resource === "identite.comptes") {
      if (targetUser(input)?.role === "ADMIN" || input.body?.role === "ADMIN")
        return { deny: denied(TEAM_MSG.adminOnly) };
    }
    if (regions && method !== "GET") {
      const region = REGION_OF[perm.resource]?.(input);
      if (!regions.some((r) => sameRegion(r, region))) return { deny: denied(TEAM_MSG.outOfScope) };
    }
    return { grant: { ...perm, roleName, regions } };
  }
  if (roleOk) return { grant: null };
  const member = teamState(db).delegations.some((d) => d.userId === user.id && isOpenDelegation(d.status));
  return { deny: denied(perm && member ? TEAM_MSG.denied : "Accès réservé à ce type de compte.") };
}

/** Lecture au périmètre REGION : seuls les éléments (listes de premier niveau) de ces régions sont renvoyés. */
export function filterByRegion(response: MockResponse, regions: string[]): MockResponse {
  const body = response.body;
  if (!body || typeof body !== "object" || !body.success) return response;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(body))
    out[k] = Array.isArray(v)
      ? v.filter((item) => item && typeof item === "object" && regions.some((r) => sameRegion(r, item.region)))
      : v;
  return { ...response, body: out };
}

/** Actions journalisées pendant la requête d'un membre : « au titre de » son rôle. */
export function stampAudit(db: MockDbData, previousHead: unknown, actorId: string, roleName: string): boolean {
  let stamped = false;
  for (const entry of db.auditLog) {
    if (entry === previousHead) break;
    if (entry.actorId === actorId && !entry.teamRole) {
      entry.teamRole = roleName;
      stamped = true;
    }
  }
  return stamped;
}
