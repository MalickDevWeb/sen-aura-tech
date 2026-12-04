/**
 * Espace « Équipe » côté tableau de bord : proposé si le compte (non administrateur) a une délégation ACTIVE ; ouvert
 * si l'utilisateur l'a choisi et a au moins une délégation (suspendue comprise, pour afficher « rôle suspendu »).
 */
import type { UserRole } from "@/services/api/contracts";
import { hasTeamSpace, useTeamRights, useTeamSpace } from "@/shared/shell";

export function useTeamSpaceAccess(role: UserRole) {
  const teamRights = useTeamRights();
  const teamSpaceOn = useTeamSpace();
  const member = role !== "ADMIN" && !teamRights.superAdmin;
  return {
    teamRights,
    teamAvailable: member && hasTeamSpace(teamRights),
    inTeamSpace: member && teamSpaceOn && teamRights.delegations.length > 0,
  };
}
