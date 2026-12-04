/**
 * Faux serveur — Équipe : membres et délégations (accorder, modifier, suspendre, reprendre, retirer) et
 * « mes droits ». api/contracts/v1/identite.yaml (nouveau.identite.equipe.membres, .delegations.*, moi.droits).
 */
import { datesValid, isOpenDelegation, sameScope, scopeAccepted, scopeLabel, type TeamScope } from "@/domains/identite";
import { TEAM_MSG, delegationGrantSchema, delegationUpdateSchema } from "../../../../contract/domains/equipe";
import { audit, commit, newId, type MockDbData } from "../../db";
import { fail, ok, type MockRoute } from "../../router";
import { TEAM_P, day, parseBody, superAdminOnly } from "./http";
import { delegationRoutesActions, findDelegation } from "./delegation-actions";
import {
  effectiveGrants,
  expireDelegations,
  findRole,
  teamState,
  toDelegationDTO,
  toMemberDTO,
  toRights,
  type MockDelegation,
} from "./state";

/** Une autre délégation ouverte a-t-elle déjà ce rôle sur ce périmètre pour ce compte ? */
const duplicate = (db: MockDbData, d: { id?: string; userId: string; roleId: string; scope: TeamScope }) =>
  teamState(db).delegations.some(
    (o) =>
      o.id !== d.id &&
      o.userId === d.userId &&
      o.roleId === d.roleId &&
      isOpenDelegation(o.status) &&
      sameScope(o.scope, d.scope),
  );

export const teamDelegationRoutes: MockRoute[] = [
  {
    method: "GET",
    path: `${TEAM_P}/membres`,
    auth: "user",
    handler: superAdminOnly((ctx) => {
      const all = ctx.query.get("includeEnded") === "true";
      const byUser = new Map<string, MockDelegation[]>();
      for (const d of teamState(ctx.db).delegations)
        if (all || isOpenDelegation(d.status)) byUser.set(d.userId, [...(byUser.get(d.userId) ?? []), d]);
      const members = [...byUser.entries()]
        .map(([id, list]) => ({ user: ctx.db.users.find((u) => u.id === id), list }))
        .filter((m) => !!m.user)
        .map((m) => toMemberDTO(ctx.db, m.user!, m.list))
        .sort((a, b) => a.fullName.localeCompare(b.fullName, "fr"));
      return ok({ members });
    }),
  },
  {
    method: "POST",
    path: `${TEAM_P}/delegations`,
    auth: "user",
    handler: superAdminOnly((ctx) => {
      const parsed = parseBody(delegationGrantSchema, ctx.body, TEAM_MSG.delegationInvalid);
      if ("error" in parsed) return parsed.error;
      const input = parsed.data;
      if (input.userId === ctx.user!.id) return fail(403, TEAM_MSG.self);
      const target = ctx.db.users.find((u) => u.id === input.userId);
      if (!target) return fail(404, TEAM_MSG.accountNotFound);
      const role = findRole(ctx.db, input.roleId);
      if (!role) return fail(404, TEAM_MSG.roleNotFound);
      if (target.role === "ADMIN") return fail(409, TEAM_MSG.adminTarget);
      if (target.status !== "ACTIVE" || target.anonymizedAt) return fail(409, TEAM_MSG.inactiveTarget);
      if (role.status === "ARCHIVE") return fail(409, TEAM_MSG.archived);
      const now = new Date().toISOString();
      const startsAt = input.startsAt ? new Date(input.startsAt).toISOString() : now;
      const endsAt = input.endsAt ? new Date(input.endsAt).toISOString() : null;
      if (!datesValid(startsAt, endsAt)) return fail(400, TEAM_MSG.dates, { fieldErrors: { endsAt: TEAM_MSG.dates } });
      const scope: TeamScope = input.scope ?? { type: "ALL" };
      if (!scopeAccepted(role.permissions, scope))
        return fail(400, TEAM_MSG.scope, { fieldErrors: { scope: TEAM_MSG.scope } });
      if (duplicate(ctx.db, { userId: target.id, roleId: role.id, scope })) return fail(409, TEAM_MSG.duplicate);
      const delegation: MockDelegation = {
        id: newId("DELEG"),
        userId: target.id,
        roleId: role.id,
        scope,
        startsAt,
        endsAt,
        status: "ACTIVE",
        grantedBy: ctx.user!.id,
        createdAt: now,
      };
      teamState(ctx.db).delegations.push(delegation);
      audit(
        ctx.user!.id,
        "TEAM_DELEGATION_GRANTED",
        target.id,
        `${role.name} · ${scopeLabel(scope)} · jusqu'au ${day(endsAt)}`,
      );
      commit();
      return ok({ delegation: toDelegationDTO(ctx.db, delegation) }, 201);
    }),
  },
  {
    method: "PUT",
    path: `${TEAM_P}/delegations/:delegationId`,
    auth: "user",
    handler: superAdminOnly((ctx) => {
      const d = findDelegation(ctx);
      if (!d) return fail(404, TEAM_MSG.delegationNotFound);
      if (!isOpenDelegation(d.status)) return fail(409, TEAM_MSG.ended);
      const parsed = parseBody(delegationUpdateSchema, ctx.body, TEAM_MSG.delegationInvalid);
      if ("error" in parsed) return parsed.error;
      const scope: TeamScope = parsed.data.scope ?? d.scope;
      const endsAt =
        parsed.data.endsAt === undefined ? d.endsAt : parsed.data.endsAt && new Date(parsed.data.endsAt).toISOString();
      if (parsed.data.endsAt !== undefined && !datesValid(d.startsAt, endsAt))
        return fail(400, TEAM_MSG.dates, { fieldErrors: { endsAt: TEAM_MSG.dates } });
      if (parsed.data.scope && !scopeAccepted(findRole(ctx.db, d.roleId)?.permissions ?? [], scope))
        return fail(400, TEAM_MSG.scope, { fieldErrors: { scope: TEAM_MSG.scope } });
      if (duplicate(ctx.db, { ...d, scope })) return fail(409, TEAM_MSG.duplicate);
      const before = `${scopeLabel(d.scope)}, jusqu'au ${day(d.endsAt)}`;
      d.scope = scope;
      d.endsAt = endsAt ?? null;
      audit(
        ctx.user!.id,
        "TEAM_DELEGATION_UPDATED",
        d.userId,
        `${before} → ${scopeLabel(scope)}, jusqu'au ${day(d.endsAt)}`,
      );
      commit();
      return ok({ delegation: toDelegationDTO(ctx.db, d) });
    }),
  },
  ...delegationRoutesActions,
  {
    method: "GET",
    path: "/api/v1/identite/moi/droits",
    auth: "user",
    handler: (ctx) => {
      if (expireDelegations(ctx.db)) commit();
      const superAdmin = ctx.user!.role === "ADMIN" && ctx.session!.role === "ADMIN";
      const delegations = teamState(ctx.db)
        .delegations.filter((d) => d.userId === ctx.user!.id && isOpenDelegation(d.status))
        .map((d) => toDelegationDTO(ctx.db, d));
      return ok({
        superAdmin,
        permissions: superAdmin ? [] : toRights(effectiveGrants(ctx.db, ctx.user!.id)),
        delegations,
      });
    },
  },
];
