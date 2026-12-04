/**
 * Espace « Équipe » d'un membre (délégation reçue du super-administrateur) : le menu d'administration réduit aux
 * onglets couverts par ses droits (table ADMIN_TAB_RESOURCES de la coque), et le raccourci depuis son espace habituel.
 */
import { LogOut, UsersRound } from "lucide-react";
import type { DashboardMenuItem } from "@/shared/layouts/dashboard/DashboardLayout";
import { canOpenAdminTab, type TeamRightsState } from "@/shared/shell";
import { ADMIN_MENU } from "./staff";
import type { RoleMenuConfig } from "./types";

export const TEAM_SHORTCUT: DashboardMenuItem = { id: "action:team", label: "Espace Équipe", icon: UsersRound };

export function teamMenu(rights: TeamRightsState): RoleMenuConfig {
  const items = ADMIN_MENU.items.filter((item) => canOpenAdminTab(rights, item.id));
  const roles = rights.delegations.filter((d) => d.status === "ACTIVE").map((d) => d.roleName);
  return {
    spaceLabel: "Espace Équipe",
    roleLabel: roles.join(" · ") || "Membre de l'équipe",
    items,
    mobileTabs: items.slice(0, 4).map((item) => ({ id: item.id, label: item.label.split(" ")[0] })),
    secondary: [{ id: "action:leave_team", label: "Quitter l'espace Équipe", icon: LogOut }],
  };
}
