/** Menus des espaces connectés : types de la configuration par rôle. */
import type { DashboardMenuItem } from "@/shared/layouts/dashboard/DashboardLayout";

export type MenuAction =
  | "action:activate_pro"
  | "action:ambassador"
  | "action:ambassador_page"
  | "action:leave_ambassador"
  | "action:partner"
  | "action:leave_partner"
  | "action:team"
  | "action:leave_team";

export interface RoleMenuConfig {
  /** Libellé de l'espace (barre supérieure) */
  spaceLabel: string;
  /** Libellé du rôle sous le nom de l'utilisateur */
  roleLabel: string;
  items: DashboardMenuItem[];
  secondary?: DashboardMenuItem[];
  /**
   * Mobile et tablette : les 4 onglets de la barre inférieure (identifiants d'`items`, libellé court en option).
   * Un 5e bouton « Plus » ouvre le menu complet. Sur ordinateur, la barre latérale reste seule.
   */
  mobileTabs?: { id: string; label: string }[];
}
