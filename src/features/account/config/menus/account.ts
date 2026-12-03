/** Entrée « Mon compte » : ajoutée au menu de CHAQUE rôle (même écran partagé, voir AccountSettingsTab). */
import { UserCog } from "lucide-react";
import type { RoleMenuConfig } from "./types";

export const ACCOUNT_TAB = "account";

export const withAccountItem = (menu: RoleMenuConfig): RoleMenuConfig => ({
  ...menu,
  items: [...menu.items, { id: ACCOUNT_TAB, label: "Mon compte", icon: UserCog }],
});
