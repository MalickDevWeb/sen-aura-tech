/**
 * Menus des espaces connectés — UNE configuration par rôle, rendue par le DashboardLayout partagé.
 * Ajouter / renommer / réordonner une entrée = modifier ce fichier, pas un composant.
 *
 * `items`     : onglets de l'espace (id = identifiant d'onglet utilisé par le tableau de bord du rôle)
 * `secondary` : raccourcis-actions (id préfixé « action: », traités par DashboardPage)
 * Les badges (compteurs) sont ajoutés à l'exécution avec des données réelles : voir `withBadges`.
 */
// Point d'entrée : menus rangés dans ./menus/
import type { UserRole } from "@/services/api/contracts";
import type { RoleMenuConfig } from "./menus/types";
import { CLIENT_MENU, FORMATEUR_MENU, PROFESSIONAL_MENU } from "./menus/members";
import { ADMIN_MENU, AMBASSADOR_MENU, VENDEUR_MENU } from "./menus/staff";
import { withAccountItem } from "./menus/account";
import { withSubscriptionItem } from "./menus/subscription";

export type { MenuAction, RoleMenuConfig } from "./menus/types";
export { withBadges } from "./menus/withBadges";
export { PARTNER_MENU, PARTNER_SHORTCUT } from "./menus/partner";
export { TEAM_SHORTCUT, teamMenu } from "./menus/team";
export { ACCOUNT_TAB } from "./menus/account";
export { SUBSCRIPTION_TAB } from "./menus/subscription";

export const ROLE_MENUS: Record<UserRole, RoleMenuConfig> = {
  CLIENT: withAccountItem(CLIENT_MENU),
  PROFESSIONAL: withAccountItem(withSubscriptionItem(PROFESSIONAL_MENU)),
  FORMATEUR: withAccountItem(withSubscriptionItem(FORMATEUR_MENU)),
  VENDEUR: withAccountItem(withSubscriptionItem(VENDEUR_MENU)),
  ADMIN: withAccountItem(ADMIN_MENU),
  AMBASSADOR: withAccountItem(AMBASSADOR_MENU),
};
