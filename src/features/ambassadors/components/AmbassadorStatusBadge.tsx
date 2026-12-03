import React from "react";
import { StatusBadge } from "@/shared/ui";
import { statusLabel } from "../constants/program";

/**
 * Les statuts du programme sont en français côté API (NOUVEAU, PROJET_SIGNE, COMMISSION_VALIDEE…).
 * On les ramène aux statuts génériques de StatusBadge (même code couleur partout) avec le libellé FR.
 */
const TO_GENERIC: Record<string, string> = {
  NOUVEAU: "NEW",
  CONTACTE: "IN_PROGRESS",
  PROPOSITION_ENVOYEE: "PROCESSING",
  NEGOCIATION: "PENDING",
  PROJET_SIGNE: "ACCEPTED",
  PAYE: "PAID",
  PERDU: "CANCELLED",
  EN_ATTENTE: "PENDING",
  VALIDE: "VALIDATED",
  REFUSE: "REJECTED",
  REJETE: "REJECTED",
  COMPLEMENT_DEMANDE: "PENDING",
  EN_ATTENTE_PAIEMENT_CLIENT: "PENDING",
  COMMISSION_VALIDEE: "VALIDATED",
  PAIEMENT_DEMANDE: "PROCESSING",
  ANNULEE: "CANCELLED",
  SUSPENDU: "CANCELLED",
};

export const AmbassadorStatusBadge: React.FC<{ status: string; className?: string }> = ({ status, className }) => (
  <StatusBadge status={TO_GENERIC[status] ?? status} label={statusLabel(status)} className={className} />
);
