/**
 * Faux serveur — Équipe : données (rôles, délégations), expiration à la lecture, droits effectifs d'un compte
 * et formes renvoyées (DTO). Règles : domaine identite (src/domains/identite) ; messages : contrat equipe.
 */
import {
  REGION_RESOURCES,
  TEAM_ACTIONS,
  delegationEffective,
  isOpenDelegation,
  sameScope,
  scopeLabel,
  shouldExpire,
  type DelegationStatus,
  type TeamAction,
  type TeamPermission,
  type TeamScope,
} from "@/domains/identite";
import type { DelegationDTO, TeamMemberDTO, TeamRightDTO, TeamRoleDTO } from "../../../../contract/domains/equipe";
import type { MockDbData, MockUser } from "../../db";
import { PERMISSIONS_CATALOG } from "./catalogue";
import { seedTeam } from "./seed";

export interface MockTeamRole {
  id: string;
  name: string;
  description?: string;
  permissions: TeamPermission[];
  template: boolean;
  status: "ACTIF" | "ARCHIVE";
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface MockDelegation {
  id: string;
  userId: string;
  roleId: string;
  scope: TeamScope;
  startsAt: string;
  endsAt: string | null;
  status: DelegationStatus;
  reason?: string;
  grantedBy: string;
  createdAt: string;
}

export interface MockTeamState {
  roles: MockTeamRole[];
  delegations: MockDelegation[];
}

/** Rôles et délégations (créés au premier accès : rôles modèles + délégation du compte TEST Équipe). */
export function teamState(db: MockDbData): MockTeamState {
  if (!db.team) db.team = seedTeam(db);
  return db.team;
}

/** Lecture = expiration : délégation ouverte dont la date de fin est passée → EXPIREE. Renvoie vrai si changé. */
export function expireDelegations(db: MockDbData, now = Date.now()): boolean {
  let changed = false;
  for (const d of teamState(db).delegations)
    if (shouldExpire(d, now)) {
      d.status = "EXPIREE";
      changed = true;
    }
  return changed;
}

export const findRole = (db: MockDbData, id: string) => teamState(db).roles.find((r) => r.id === id);
export const membersCount = (db: MockDbData, roleId: string) =>
  teamState(db).delegations.filter((d) => d.roleId === roleId && isOpenDelegation(d.status)).length;

/** Nom normalisé (sans casse ni accents ni espaces doublés) : unicité des noms de rôles ACTIF. */
export const roleNameKey = (name: string) =>
  name.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim().toLowerCase();

export const toRoleDTO = (db: MockDbData, r: MockTeamRole): TeamRoleDTO => ({
  id: r.id,
  name: r.name,
  ...(r.description ? { description: r.description } : {}),
  permissions: r.permissions,
  template: r.template,
  status: r.status,
  membersCount: membersCount(db, r.id),
  createdAt: r.createdAt,
  updatedAt: r.updatedAt,
});

export const withLabel = (scope: TeamScope): TeamScope => ({ ...scope, label: scopeLabel(scope) });

export const toDelegationDTO = (db: MockDbData, d: MockDelegation): DelegationDTO => ({
  id: d.id,
  userId: d.userId,
  roleId: d.roleId,
  roleName: findRole(db, d.roleId)?.name ?? "Rôle supprimé",
  scope: withLabel(d.scope),
  startsAt: d.startsAt,
  endsAt: d.endsAt,
  status: d.status,
  ...(d.reason ? { reason: d.reason } : {}),
  grantedBy: db.users.find((u) => u.id === d.grantedBy)?.fullName ?? "Super-administrateur",
  createdAt: d.createdAt,
});

export function toMemberDTO(db: MockDbData, user: MockUser, delegations: MockDelegation[]): TeamMemberDTO {
  const last = db.auditLog.find((e) => e.actorId === user.id && e.teamRole);
  return {
    userId: user.id,
    fullName: user.anonymizedAt ? "Compte supprimé" : user.fullName,
    ...(user.anonymizedAt ? {} : { phone: user.phone }),
    role: user.role,
    accountStatus: user.status,
    delegations: delegations.map((d) => toDelegationDTO(db, d)),
    ...(last ? { lastActivityAt: last.at } : {}),
  };
}

/** Une permission détenue par un compte, avec le périmètre et le rôle de la délégation qui la donne. */
export interface TeamGrantLine {
  resource: string;
  action: TeamAction;
  scope: TeamScope;
  roleName: string;
}

/** Droits effectifs : permissions des délégations ACTIVE en cours d'un compte ACTIVE (jamais une ressource réservée). */
export function effectiveGrants(db: MockDbData, userId: string, now = Date.now()): TeamGrantLine[] {
  const user = db.users.find((u) => u.id === userId);
  if (!user || user.status !== "ACTIVE" || user.anonymizedAt || user.role === "ADMIN") return [];
  const out: TeamGrantLine[] = [];
  for (const d of teamState(db).delegations) {
    const role = findRole(db, d.roleId);
    if (d.userId !== userId || !role || role.status !== "ACTIF" || !delegationEffective(d, now)) continue;
    for (const p of role.permissions) {
      const res = PERMISSIONS_CATALOG.find((r) => r.id === p.resource);
      if (!res || res.reserved || !res.actions.includes(p.action)) continue; // permission orpheline ignorée
      // Rôle élargi après coup à une ressource sans région : une délégation REGION ne la donne pas (jamais plus large).
      if (d.scope.type !== "ALL" && !(d.scope.type === "REGION" && regionCapable(p.resource))) continue;
      out.push({ resource: p.resource, action: p.action, scope: d.scope, roleName: role.name });
    }
  }
  return out;
}

/** Regroupe les droits par ressource (actions dans l'ordre des colonnes, union des périmètres). */
export function toRights(lines: TeamGrantLine[]): TeamRightDTO[] {
  const by = new Map<string, TeamRightDTO>();
  for (const l of lines) {
    const right = by.get(l.resource) ?? { resource: l.resource, actions: [], scopes: [] };
    if (!right.actions.includes(l.action)) right.actions.push(l.action);
    if (!right.scopes.some((s) => sameScope(s, l.scope))) right.scopes.push(withLabel(l.scope));
    by.set(l.resource, right);
  }
  return [...by.values()].map((r) => ({
    ...r,
    actions: TEAM_ACTIONS.filter((a) => r.actions.includes(a)),
  }));
}

/** Ressource dont les données ont une région (périmètre REGION applicable). */
export const regionCapable = (resource: string) => REGION_RESOURCES.includes(resource);
