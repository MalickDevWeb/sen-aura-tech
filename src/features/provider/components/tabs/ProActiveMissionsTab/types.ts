import type { FieldErrors } from "@/shared/validation";
import type { Mission } from "../../../hooks/useProDashboard";

/** Clôture d'une intervention côté tableau de bord (rapport + photo facultatifs). */
export type FinalizeMission = (
  mission: Mission,
  input: { technicianReport?: string; completionPhoto?: string },
) => Promise<{ ok: true } | { ok: false; error: string; fieldErrors?: FieldErrors }>;

export interface ProActiveMissionsTabProps {
  activeMissions: Mission[];
  loading: boolean;
  actionLoading: string | null;
  onGoAvailable: () => void;
  onUpdateStep: (id: string, status: "EN_ROUTE" | "SUR_SITE" | "TRAVAUX_EN_COURS") => void;
  onFinalize: FinalizeMission;
}
