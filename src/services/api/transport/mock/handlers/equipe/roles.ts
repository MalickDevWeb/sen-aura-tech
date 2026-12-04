/**
 * Faux serveur — Équipe : catalogue des permissions et rôles sur mesure (créer, modifier, archiver).
 * api/contracts/v1/identite.yaml (nouveau.identite.equipe.catalogue, .roles, .roles.creer/.modifier/.archiver).
 */
import { TEAM_ACTIONS, normalizePermissions, type TeamPermission } from "@/domains/identite";
import { TEAM_MSG, teamRoleInputSchema } from "../../../../contract/domains/equipe";
import { audit, commit, newId } from "../../db";
import { fail, ok, type MockContext, type MockRoute } from "../../router";
import { PERMISSIONS_CATALOG } from "./catalogue";
import { TEAM_P, param, parseBody, permissionError, superAdminOnly } from "./http";
import { findRole, membersCount, roleNameKey, teamState, toRoleDTO, type MockTeamRole } from "./state";

const byFr = (a: string, b: string) => a.localeCompare(b, "fr");

/** Corps d'un rôle : schéma du contrat, permissions normalisées (« lire » d'office), nom libre parmi les ACTIF. */
function readRole(ctx: MockContext, selfId?: string) {
  const parsed = parseBody(teamRoleInputSchema, ctx.body, TEAM_MSG.roleInvalid);
  if ("error" in parsed) return parsed;
  const perms = normalizePermissions(parsed.data.permissions, PERMISSIONS_CATALOG);
  if ("problem" in perms) return { error: permissionError(perms.problem) };
  const key = roleNameKey(parsed.data.name);
  const taken = teamState(ctx.db).roles.some(
    (r) => r.id !== selfId && r.status === "ACTIF" && roleNameKey(r.name) === key,
  );
  if (taken) return { error: fail(409, TEAM_MSG.nameTaken, { fieldErrors: { name: TEAM_MSG.nameTaken } }) };
  return { data: { ...parsed.data, permissions: perms.permissions } };
}

const keys = (perms: TeamPermission[]) => perms.map((p) => `${p.resource}:${p.action}`);

/** Rôle modifiable ? (existe, pas un modèle, pas archivé) */
function editableRole(ctx: MockContext) {
  const role = findRole(ctx.db, param(ctx, "roleId"));
  if (!role) return { error: fail(404, TEAM_MSG.roleNotFound) };
  if (role.template) return { error: fail(409, TEAM_MSG.template) };
  if (role.status === "ARCHIVE") return { error: fail(409, TEAM_MSG.archived) };
  return { role };
}

export const teamRoleRoutes: MockRoute[] = [
  {
    method: "GET",
    path: `${TEAM_P}/permissions`,
    auth: "user",
    handler: superAdminOnly(() => {
      const resources = PERMISSIONS_CATALOG.slice().sort((a, b) => byFr(a.module, b.module) || byFr(a.label, b.label));
      return ok({ actions: [...TEAM_ACTIONS], resources });
    }),
  },
  {
    method: "GET",
    path: `${TEAM_P}/roles`,
    auth: "user",
    handler: superAdminOnly((ctx) => {
      const all = ctx.query.get("includeArchived") === "true";
      const roles = teamState(ctx.db)
        .roles.filter((r) => all || r.status === "ACTIF")
        .sort((a, b) => Number(b.template) - Number(a.template) || byFr(a.name, b.name))
        .map((r) => toRoleDTO(ctx.db, r));
      return ok({ roles });
    }),
  },
  {
    method: "POST",
    path: `${TEAM_P}/roles`,
    auth: "user",
    handler: superAdminOnly((ctx) => {
      const read = readRole(ctx);
      if ("error" in read) return read.error;
      const { name, description, permissions, copyOf } = read.data;
      const now = new Date().toISOString();
      const role: MockTeamRole = {
        id: newId("ROLE"),
        name,
        ...(description ? { description } : {}),
        permissions,
        template: false,
        status: "ACTIF",
        createdBy: ctx.user!.id,
        createdAt: now,
        updatedAt: now,
      };
      teamState(ctx.db).roles.push(role);
      const source = copyOf ? findRole(ctx.db, copyOf) : undefined;
      const from = source ? ` · copie de « ${source.name} »` : "";
      audit(ctx.user!.id, "TEAM_ROLE_CREATED", role.id, `${name} · ${permissions.length} permission(s)${from}`);
      commit();
      return ok({ role: toRoleDTO(ctx.db, role) }, 201);
    }),
  },
  {
    method: "PUT",
    path: `${TEAM_P}/roles/:roleId`,
    auth: "user",
    handler: superAdminOnly((ctx) => {
      const found = editableRole(ctx);
      if ("error" in found) return found.error;
      const read = readRole(ctx, found.role.id);
      if ("error" in read) return read.error;
      const role = found.role;
      const before = keys(role.permissions);
      const after = keys(read.data.permissions);
      const added = after.filter((k) => !before.includes(k));
      const removed = before.filter((k) => !after.includes(k));
      const oldName = role.name;
      role.name = read.data.name;
      role.description = read.data.description || undefined;
      role.permissions = read.data.permissions;
      role.updatedAt = new Date().toISOString();
      const holders = new Set(
        teamState(ctx.db)
          .delegations.filter((d) => d.roleId === role.id && d.status === "ACTIVE")
          .map((d) => d.userId),
      );
      const rename = oldName !== role.name ? `« ${oldName} » → « ${role.name} » · ` : `${role.name} · `;
      const diff = [
        added.length ? `ajout : ${added.join(", ")}` : "",
        removed.length ? `retrait : ${removed.join(", ")}` : "",
      ];
      audit(
        ctx.user!.id,
        "TEAM_ROLE_UPDATED",
        role.id,
        rename + (diff.filter(Boolean).join(" ; ") || "permissions inchangées"),
      );
      commit();
      return ok({ role: toRoleDTO(ctx.db, role), affectedMembers: holders.size });
    }),
  },
  {
    method: "POST",
    path: `${TEAM_P}/roles/:roleId/archivage`,
    auth: "user",
    handler: superAdminOnly((ctx) => {
      const found = editableRole(ctx);
      if ("error" in found) return found.error;
      const used = membersCount(ctx.db, found.role.id);
      if (used > 0) return fail(409, TEAM_MSG.roleUsed(used));
      found.role.status = "ARCHIVE";
      found.role.updatedAt = new Date().toISOString();
      audit(ctx.user!.id, "TEAM_ROLE_ARCHIVED", found.role.id, found.role.name);
      commit();
      return ok({ role: toRoleDTO(ctx.db, found.role) });
    }),
  },
];
