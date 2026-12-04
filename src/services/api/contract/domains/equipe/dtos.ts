/**
 * Équipe (identite) : formes des réponses (api/contracts/v1/identite.yaml, DTO PermissionDto, RessourcePermissionDto,
 * RoleEquipeDto, PerimetreDto, DelegationDto, MembreEquipeDto, DroitDto).
 */
import type { DelegationStatus, TeamAction, TeamPermission, TeamResource, TeamScope } from "@/domains/identite";
import type { UserRole } from "../../types";

export type { DelegationStatus, TeamAction, TeamPermission, TeamResource, TeamScope };
export type TeamPermissionDTO = TeamPermission;
export type TeamResourceDTO = TeamResource;
export type TeamScopeDTO = TeamScope;

/** GET /permissions : colonnes et lignes de la grille (réservées comprises, affichées grisées). */
export interface TeamCatalogDTO {
  actions: TeamAction[];
  resources: TeamResourceDTO[];
}

export type TeamRoleStatus = "ACTIF" | "ARCHIVE";

export interface TeamRoleDTO {
  id: string;
  name: string;
  description?: string;
  permissions: TeamPermissionDTO[];
  /** Rôle modèle : copiable, jamais modifié ni archivé. */
  template: boolean;
  status: TeamRoleStatus;
  /** Délégations ACTIVE ou SUSPENDUE qui l'utilisent. */
  membersCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface DelegationDTO {
  id: string;
  userId: string;
  roleId: string;
  roleName: string;
  scope: TeamScopeDTO;
  startsAt: string;
  /** null = sans limite. */
  endsAt: string | null;
  status: DelegationStatus;
  /** Motif de la suspension ou du retrait. */
  reason?: string;
  /** Nom du super-administrateur. */
  grantedBy: string;
  createdAt: string;
}

export interface TeamMemberDTO {
  userId: string;
  /** « Compte supprimé » si anonymisé. */
  fullName: string;
  phone?: string;
  /** Rôle principal du compte (CLIENT…). */
  role: UserRole;
  accountStatus: "ACTIVE" | "SUSPENDED";
  delegations: DelegationDTO[];
  /** Dernière action journalisée au titre d'une délégation. */
  lastActivityAt?: string;
}

/** Droits effectifs sur une ressource (union des délégations ACTIVE en cours). */
export interface TeamRightDTO {
  resource: string;
  actions: TeamAction[];
  scopes: TeamScopeDTO[];
}

/** GET /api/v1/identite/moi/droits */
export interface MyTeamRightsDTO {
  /** Compte ADMIN : tous les droits, réservés compris. */
  superAdmin: boolean;
  /** Vide pour un ADMIN et pour un compte sans délégation. */
  permissions: TeamRightDTO[];
  /** Délégations ACTIVE et SUSPENDUE du compte. */
  delegations: DelegationDTO[];
}
