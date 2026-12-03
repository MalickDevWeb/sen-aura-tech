/** Menus des espaces connectés : ajout des compteurs (badges) aux entrées. */
import type { DashboardMenuItem } from "@/shared/layouts/dashboard/DashboardLayout";

/** Ajoute des compteurs (données réelles) aux entrées ; 0 / undefined = pas de badge. */
export function withBadges(
  items: DashboardMenuItem[],
  badges: Record<string, number | undefined>,
): DashboardMenuItem[] {
  return items.map((item) => {
    const n = badges[item.id];
    return n ? { ...item, badge: n } : item;
  });
}
