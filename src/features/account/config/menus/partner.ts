/** Menu de l'espace Partenaire et raccourci du menu Client. */
import { BadgeCheck, FolderKanban, Handshake, LayoutDashboard, LogOut, ShieldCheck, Wallet } from "lucide-react";
import type { DashboardMenuItem } from "@/shared/layouts/dashboard/DashboardLayout";
import type { RoleMenuConfig } from "./types";

/** Espace Partenaire (compte relié à une fiche partenaire) — ouvert depuis le sélecteur d'espace ou le menu Client. */
export const PARTNER_MENU: RoleMenuConfig = {
  mobileTabs: [
    { id: "overview", label: "Accueil" },
    { id: "projects", label: "Projets" },
    { id: "payouts", label: "Commissions" },
    { id: "badge", label: "Badge" },
  ],
  spaceLabel: "Espace Partenaire",
  roleLabel: "Partenaire officiel",
  items: [
    { id: "overview", label: "Tableau de bord", icon: LayoutDashboard },
    { id: "badge", label: "Mon badge partenaire", icon: BadgeCheck },
    { id: "projects", label: "Mes projets", icon: FolderKanban },
    { id: "payouts", label: "Commissions & retraits", icon: Wallet },
    { id: "security", label: "Sécurité du compte", icon: ShieldCheck },
  ],
  secondary: [{ id: "action:leave_partner", label: "Espace client", icon: LogOut }],
};

/** Raccourci ajouté au menu Client d'un compte partenaire */
export const PARTNER_SHORTCUT: DashboardMenuItem = {
  id: "action:partner",
  label: "Espace partenaire",
  icon: Handshake,
};
