/**
 * Contrat « équipe » de la coque : droits d'équipe de la session (affichage seulement ; le serveur revérifie) et
 * espace « Équipe » d'un membre. Ce que le rôle ne permet pas N'APPARAÎT PAS :
 *   - droits d'un écran en un appel : `const can = useRights({ edit: ["devis.devis", "modifier"], viewAs: "superAdmin" })` ;
 *   - un bouton, une section : `{can.edit && …}` ou `<Can resource="devis.devis" action="modifier">…</Can>` ;
 *   - des onglets / sections d'écran : `useAllowed([{ id, label, need: ["paiements.paiements", "lire"] }, …])` ;
 *   - une action de tableau : `allowIf(can.edit, action)` ; un lien vers un autre onglet : `useCanOpenTab("partners")`.
 */
export {
  canDo,
  getTeamRights,
  hasTeamSpace,
  reloadTeamRights,
  hasRight,
  rightsOf,
  useAllowed,
  useCan,
  useIsSuperAdmin,
  useRights,
  useTeamRights,
  type RightSpec,
  type TeamRightsState,
} from "@/shared/state/team-rights";
export { setTeamSpace, useTeamSpace } from "@/shared/state/team-space";
export { allowIf } from "./team-gate";
export { ADMIN_TAB_RESOURCES, allowedAdminTabs, canOpenAdminTab, useCanOpenTab } from "@/shared/state/team-tabs";
export { Can } from "./can";
