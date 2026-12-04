/** Faux serveur — Équipe : outils communs des routes (accès super-administrateur, corps validé, erreurs). */
import type { PermissionProblem } from "@/domains/identite";
import { validate, type z } from "@/shared/validation";
import { TEAM_MSG } from "../../../../contract/domains/equipe";
import { commit } from "../../db";
import { fail, type MockContext, type MockHandler, type MockResponse } from "../../router";
import { expireDelegations } from "./state";

export const TEAM_P = "/api/v1/identite/admin/equipe";

/**
 * Route de gestion de l'équipe : ressource identite.equipe RÉSERVÉE, donc compte ADMIN seulement (un membre, même
 * avec des délégations, reçoit 403). Chaque accès passe d'abord l'expiration des délégations (date de fin passée).
 */
export const superAdminOnly =
  (handler: MockHandler): MockHandler =>
  (ctx) => {
    if (ctx.session?.role !== "ADMIN" || ctx.user?.role !== "ADMIN") return fail(403, TEAM_MSG.notAdmin);
    if (expireDelegations(ctx.db)) commit();
    return handler(ctx);
  };

/** Corps validé par le schéma du contrat ; sinon 400 avec le message du contrat et les erreurs par champ. */
export function parseBody<S extends z.ZodTypeAny>(
  schema: S,
  body: unknown,
  message?: string,
): { data: z.output<S> } | { error: MockResponse } {
  const res = validate(schema, body ?? {});
  if (res.ok) return { data: res.data };
  return {
    error: fail(400, message ?? Object.values(res.errors)[0] ?? "Données invalides.", { fieldErrors: res.errors }),
  };
}

export function permissionError(problem: PermissionProblem): MockResponse {
  if (problem.code === "EMPTY")
    return fail(400, TEAM_MSG.noPermission, { fieldErrors: { permissions: TEAM_MSG.noPermission } });
  if (problem.code === "RESERVED") return fail(400, TEAM_MSG.reserved(problem.resource));
  return fail(400, TEAM_MSG.unknown(problem.resource, problem.action));
}

export const param = (ctx: MockContext, key: string) => ctx.params[key] ?? "";

/** « 12 mars 2027 » pour le journal. */
export const day = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }) : "sans limite";
