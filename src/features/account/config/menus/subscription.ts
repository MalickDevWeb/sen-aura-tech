/** Entrée « Mon abonnement » : ajoutée aux menus des profils pro abonnés (prestataire, vendeur, formateur). */
import { BadgeCheck } from "lucide-react";
import type { RoleMenuConfig } from "./types";

export const SUBSCRIPTION_TAB = "subscription";

export const withSubscriptionItem = (menu: RoleMenuConfig): RoleMenuConfig => ({
  ...menu,
  items: [...menu.items, { id: SUBSCRIPTION_TAB, label: "Mon abonnement", icon: BadgeCheck }],
});
