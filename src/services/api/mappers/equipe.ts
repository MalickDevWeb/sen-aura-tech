/**
 * Mappeurs de l'Équipe (identite) : catalogue, rôles, délégations, membres, « mes droits ».
 * Contrat : contract/domains/equipe.ts. Prudence par défaut (jamais plus de droits que le serveur n'en donne) :
 * action inconnue écartée, statut de délégation illisible = SUSPENDUE, rôle illisible = ARCHIVE, périmètre illisible
 * = ITEM (le plus étroit) ; « superAdmin » seulement si le serveur l'affirme.
 */
import { TEAM_ACTIONS, type TeamAction } from "@/domains/identite";
import type {
  DelegationDTO,
  DelegationStatus,
  MyTeamRightsDTO,
  TeamCatalogDTO,
  TeamMemberDTO,
  TeamPermissionDTO,
  TeamResourceDTO,
  TeamRightDTO,
  TeamRoleDTO,
  TeamScopeDTO,
} from "../contract/domains/equipe";
import { f, isRecord, mapper, type Field } from "./core";
import { USER_ROLES } from "./account";

const DELEGATION_STATUSES: readonly DelegationStatus[] = ["ACTIVE", "SUSPENDUE", "RETIREE", "EXPIREE"];
const SCOPE_TYPES: readonly TeamScopeDTO["type"][] = ["ALL", "REGION", "CATEGORY", "ITEM"];

const actionOf = (v: unknown): TeamAction | undefined => {
  const s = typeof v === "string" ? v.trim().toLowerCase() : "";
  return TEAM_ACTIONS.find((a) => a === s);
};

/** Liste d'actions : seules les six actions connues sont gardées (dans l'ordre reçu, sans doublon). */
const actions = (): Field<TeamAction[]> =>
  f.custom((v) => (Array.isArray(v) ? [...new Set(v.map(actionOf).filter((a): a is TeamAction => !!a))] : []));

/** Liste de permissions : une permission à l'action inconnue est écartée (jamais transformée en autre droit). */
const permissions = (): Field<TeamPermissionDTO[]> =>
  f.custom((v) =>
    Array.isArray(v)
      ? v.filter(isRecord).flatMap((p) => {
          const action = actionOf(p.action);
          const resource = typeof p.resource === "string" ? p.resource : "";
          return action && resource ? [{ resource, action }] : [];
        })
      : [],
  );

export const toTeamScope = mapper<TeamScopeDTO>({
  type: f.oneOf(SCOPE_TYPES, "ITEM"),
  value: f.optStr(),
  label: f.optStr(),
});

export const toTeamResource = mapper<TeamResourceDTO>({
  id: f.str(),
  module: f.str(),
  label: f.str(),
  actions: actions(),
  reserved: f.bool(true),
});

export const toTeamCatalog = mapper<TeamCatalogDTO>({
  actions: actions(),
  resources: f.list(toTeamResource),
});

export const toTeamRole = mapper<TeamRoleDTO>({
  id: f.str(),
  name: f.str(),
  description: f.optStr(),
  permissions: permissions(),
  template: f.bool(),
  status: f.oneOf(["ACTIF", "ARCHIVE"] as const, "ARCHIVE"),
  membersCount: f.num(),
  createdAt: f.date(),
  updatedAt: f.date(),
});

export const toDelegation = mapper<DelegationDTO>({
  id: f.str(),
  userId: f.str(),
  roleId: f.str(),
  roleName: f.str(),
  scope: f.obj(toTeamScope),
  startsAt: f.date(),
  endsAt: f.orNull(f.optDate()),
  status: f.oneOf(DELEGATION_STATUSES, "SUSPENDUE"),
  reason: f.optStr(),
  grantedBy: f.str(),
  createdAt: f.date(),
});

export const toTeamMember = mapper<TeamMemberDTO>({
  userId: f.str(),
  fullName: f.str("Compte supprimé"),
  phone: f.optStr(),
  role: f.oneOf(USER_ROLES, "CLIENT"),
  accountStatus: f.oneOf(["ACTIVE", "SUSPENDED"] as const, "SUSPENDED"),
  delegations: f.list(toDelegation),
  lastActivityAt: f.optDate(),
});

export const toTeamRight = mapper<TeamRightDTO>({
  resource: f.str(),
  actions: actions(),
  scopes: f.list(toTeamScope),
});

export const toMyTeamRights = mapper<MyTeamRightsDTO>({
  superAdmin: f.custom((v) => v === true),
  permissions: f.list(toTeamRight),
  delegations: f.list(toDelegation),
});
