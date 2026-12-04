/**
 * Équipe (identite) : catalogue des permissions, rôles sur mesure, délégations (super-administrateur) et
 * « mes droits » (tout compte connecté). Contrat : contract/domains/equipe.ts ; réponses passées par ../mappers/equipe.ts.
 */
import type { DelegationGrantInput, DelegationUpdateInput, TeamRoleInput } from "../contract/domains/equipe";
import { request } from "../transport";
import { f, mapped, shape } from "../mappers/core";
import { toDelegation, toMyTeamRights, toTeamCatalog, toTeamMember, toTeamRole } from "../mappers/equipe";

const P = "/api/v1/identite/admin/equipe";
const id = (value: string) => encodeURIComponent(value);

const oneRole = shape({ role: f.optObj(toTeamRole) });
const oneDelegation = shape({ delegation: f.optObj(toDelegation) });

export const equipeApi = {
  catalog() {
    return mapped(request("GET", `${P}/permissions`), toTeamCatalog);
  },
  listRoles(includeArchived = false) {
    return mapped(
      request("GET", `${P}/roles`, { query: includeArchived ? { includeArchived: "true" } : undefined }),
      shape({ roles: f.list(toTeamRole) }),
    );
  },
  createRole(body: TeamRoleInput) {
    return mapped(request("POST", `${P}/roles`, { body }), oneRole);
  },
  updateRole(roleId: string, body: TeamRoleInput) {
    return mapped(
      request("PUT", `${P}/roles/${id(roleId)}`, { body }),
      shape({ role: f.optObj(toTeamRole), affectedMembers: f.num() }),
    );
  },
  archiveRole(roleId: string) {
    return mapped(request("POST", `${P}/roles/${id(roleId)}/archivage`), oneRole);
  },
  listMembers(includeEnded = false) {
    return mapped(
      request("GET", `${P}/membres`, { query: includeEnded ? { includeEnded: "true" } : undefined }),
      shape({ members: f.list(toTeamMember) }),
    );
  },
  grant(body: DelegationGrantInput) {
    return mapped(request("POST", `${P}/delegations`, { body }), oneDelegation);
  },
  updateDelegation(delegationId: string, body: DelegationUpdateInput) {
    return mapped(request("PUT", `${P}/delegations/${id(delegationId)}`, { body }), oneDelegation);
  },
  suspend(delegationId: string, reason?: string) {
    return mapped(
      request("POST", `${P}/delegations/${id(delegationId)}/suspension`, { body: reason ? { reason } : {} }),
      oneDelegation,
    );
  },
  resume(delegationId: string) {
    return mapped(request("POST", `${P}/delegations/${id(delegationId)}/reprise`), oneDelegation);
  },
  revoke(delegationId: string, reason?: string) {
    return mapped(
      request("POST", `${P}/delegations/${id(delegationId)}/retrait`, { body: reason ? { reason } : {} }),
      oneDelegation,
    );
  },
  /** Droits effectifs du compte connecté (après connexion ; le serveur revérifie chaque route). */
  myRights() {
    return mapped(request("GET", "/api/v1/identite/moi/droits"), toMyTeamRights);
  },
};
