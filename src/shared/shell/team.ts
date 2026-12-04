/**
 * Contrat « équipe » de la coque : droits d'équipe de la session (affichage seulement ; le serveur revérifie) et
 * espace « Équipe » d'un membre. Un module affiche un bouton avec `useCan("support.tickets", "modifier")`, une action de tableau avec
 * `allowIf(useCan(…), action)`.
 */
export {
  canDo,
  getTeamRights,
  hasTeamSpace,
  reloadTeamRights,
  useCan,
  useIsSuperAdmin,
  useTeamRights,
  type TeamRightsState,
} from "@/shared/state/team-rights";
export { setTeamSpace, useTeamSpace } from "@/shared/state/team-space";
export { allowIf } from "./team-gate";
export { ADMIN_TAB_RESOURCES, allowedAdminTabs, canOpenAdminTab } from "@/shared/state/team-tabs";
