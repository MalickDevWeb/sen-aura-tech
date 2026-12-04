/**
 * Faux serveur — Équipe : cycle de vie d'une délégation (suspendre, reprendre, retirer). Les droits sont coupés ou
 * rendus immédiatement (la garde centrale relit les délégations à chaque requête).
 */
import { scopeLabel } from "@/domains/identite";
import { TEAM_MSG, delegationReasonSchema } from "../../../../contract/domains/equipe";
import { audit, commit } from "../../db";
import { fail, ok, type MockContext, type MockRoute } from "../../router";
import { TEAM_P, param, parseBody, superAdminOnly } from "./http";
import { findRole, teamState, toDelegationDTO } from "./state";

export const findDelegation = (ctx: MockContext) =>
  teamState(ctx.db).delegations.find((d) => d.id === param(ctx, "delegationId"));

const ended = (status: string) => status === "RETIREE" || status === "EXPIREE";

/** Motif facultatif (300 caractères au plus) ; « Motif : … » ajouté au journal. */
function reasonOf(ctx: MockContext) {
  const parsed = parseBody(delegationReasonSchema, ctx.body, TEAM_MSG.reasonTooLong);
  if ("error" in parsed) return parsed;
  return { reason: parsed.data.reason || undefined };
}

export const delegationRoutesActions: MockRoute[] = [
  {
    method: "POST",
    path: `${TEAM_P}/delegations/:delegationId/suspension`,
    auth: "user",
    handler: superAdminOnly((ctx) => {
      const r = reasonOf(ctx);
      if ("error" in r) return r.error;
      const d = findDelegation(ctx);
      if (!d) return fail(404, TEAM_MSG.delegationNotFound);
      if (d.status !== "ACTIVE") return fail(409, TEAM_MSG.notActive);
      d.status = "SUSPENDUE";
      d.reason = r.reason;
      const role = findRole(ctx.db, d.roleId)?.name ?? "";
      audit(
        ctx.user!.id,
        "TEAM_DELEGATION_SUSPENDED",
        d.userId,
        [role, r.reason && `Motif : ${r.reason}`].filter(Boolean).join(" · "),
      );
      commit();
      return ok({ delegation: toDelegationDTO(ctx.db, d) });
    }),
  },
  {
    method: "POST",
    path: `${TEAM_P}/delegations/:delegationId/reprise`,
    auth: "user",
    handler: superAdminOnly((ctx) => {
      const d = findDelegation(ctx);
      if (!d) return fail(404, TEAM_MSG.delegationNotFound);
      if (ended(d.status)) return fail(409, TEAM_MSG.ended);
      if (d.status !== "SUSPENDUE") return fail(409, TEAM_MSG.notSuspended);
      const role = findRole(ctx.db, d.roleId);
      if (!role || role.status === "ARCHIVE") return fail(409, TEAM_MSG.archived);
      d.status = "ACTIVE";
      d.reason = undefined;
      audit(ctx.user!.id, "TEAM_DELEGATION_RESUMED", d.userId, `${role.name} · ${scopeLabel(d.scope)}`);
      commit();
      return ok({ delegation: toDelegationDTO(ctx.db, d) });
    }),
  },
  {
    method: "POST",
    path: `${TEAM_P}/delegations/:delegationId/retrait`,
    auth: "user",
    handler: superAdminOnly((ctx) => {
      const r = reasonOf(ctx);
      if ("error" in r) return r.error;
      const d = findDelegation(ctx);
      if (!d) return fail(404, TEAM_MSG.delegationNotFound);
      if (ended(d.status)) return fail(409, TEAM_MSG.ended);
      d.status = "RETIREE";
      d.reason = r.reason;
      const role = findRole(ctx.db, d.roleId)?.name ?? "";
      audit(
        ctx.user!.id,
        "TEAM_DELEGATION_REVOKED",
        d.userId,
        [role, r.reason && `Motif : ${r.reason}`].filter(Boolean).join(" · "),
      );
      commit();
      return ok({ delegation: toDelegationDTO(ctx.db, d) });
    }),
  },
];
