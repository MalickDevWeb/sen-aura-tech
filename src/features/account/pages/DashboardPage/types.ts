import type { useDashboardData } from "../../hooks/useDashboardData";
import type { useDashboardTabs } from "../../hooks/useDashboardTabs";

export type DashboardTabs = ReturnType<typeof useDashboardTabs>;
export type DashboardData = ReturnType<typeof useDashboardData>;
