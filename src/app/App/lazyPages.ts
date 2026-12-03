import { lazy } from "react";

/**
 * Espace connecté, chargé à la demande. Les pages publiques ne sont plus déclarées ici : chaque module les
 * déclare dans son `module.ts`, et la coque les lit dans le registre (src/app/modules).
 */
export const DashboardView = lazy(() => import("@/features/account").then((m) => ({ default: m.DashboardView })));
