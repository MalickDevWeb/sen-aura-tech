/** Statut d'une mission terrain (libellé FR + couleur du StatusBadge partagé) et étape suivante. */
import React from "react";
import { StatusBadge } from "@/shared/ui";
import type { MissionStatus } from "../hooks/useProDashboard";

const STATUS: Record<MissionStatus, { key: string; label: string }> = {
  DISPONIBLE: { key: "NEW", label: "Disponible" },
  ACCEPTEE: { key: "ACCEPTED", label: "Acceptée" },
  EN_ROUTE: { key: "IN_PROGRESS", label: "En route" },
  SUR_SITE: { key: "IN_PROGRESS", label: "Sur site" },
  TRAVAUX_EN_COURS: { key: "PROCESSING", label: "Travaux en cours" },
  TERMINEE: { key: "COMPLETED", label: "Terminée" },
  ANNULEE: { key: "CANCELLED", label: "Annulée" },
};

export const MissionStatusBadge: React.FC<{ status: MissionStatus }> = ({ status }) => {
  const s = STATUS[status] ?? { key: status, label: status };
  return <StatusBadge status={s.key} label={s.label} />;
};

/** Étape terrain suivante proposée au prestataire (null = clôture). */
export const NEXT_STEP: Partial<
  Record<MissionStatus, { status: "EN_ROUTE" | "SUR_SITE" | "TRAVAUX_EN_COURS"; label: string }>
> = {
  ACCEPTEE: { status: "EN_ROUTE", label: "Je suis en route" },
  EN_ROUTE: { status: "SUR_SITE", label: "Arrivé sur site" },
  SUR_SITE: { status: "TRAVAUX_EN_COURS", label: "Démarrer les travaux" },
};
