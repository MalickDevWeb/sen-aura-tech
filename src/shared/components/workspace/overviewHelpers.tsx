/**
 * Petits utilitaires communs aux vues « Tableau de bord » des espaces (client, pro…).
 */
import React from "react";
import { StatusBadge } from "@/shared/ui";

/** Prénom affiché dans « Bonjour {prénom} 👋 ». */
export const firstName = (fullName?: string) => (fullName || "").trim().split(/\s+/)[0] || "";

/** Statuts métier en français → clé du StatusBadge partagé. */
const FR_STATUS: Record<string, string> = {
  EN_ATTENTE: "PENDING",
  NOUVEAU: "NEW",
  EN_COURS: "IN_PROGRESS",
  EN_TRAITEMENT: "PROCESSING",
  EN_PREPARATION: "PROCESSING",
  ACCEPTE: "ACCEPTED",
  VALIDE: "VALIDATED",
  TERMINE: "COMPLETED",
  TERMINEE: "COMPLETED",
  LIVRE: "DELIVERED",
  LIVREE: "DELIVERED",
  PAYE: "PAID",
  EXPEDIE: "SHIPPED",
  EXPEDIEE: "SHIPPED",
  REFUSE: "REJECTED",
  ANNULE: "CANCELLED",
  ANNULEE: "CANCELLED",
  CONFIRME: "ACCEPTED",
  CONFIRMEE: "ACCEPTED",
  EN_ETUDE: "PROCESSING",
  SUCCES: "PAID",
  ECHEC: "FAILED",
  RESOLU: "COMPLETED",
  OUVERT: "NEW",
};

/** Libellés FR pour les statuts sans équivalent dans le StatusBadge. */
const FR_LABEL: Record<string, string> = {
  PROPOSITION_ENVOYEE: "Proposition envoyée",
  EN_ETUDE: "En étude",
  EN_PREPARATION: "En préparation",
  RESOLU: "Résolu",
  OUVERT: "Ouvert",
};

const KNOWN_STATUSES = new Set([
  "PENDING",
  "NEW",
  "IN_PROGRESS",
  "PROCESSING",
  "ACCEPTED",
  "APPROVED",
  "VALIDATED",
  "COMPLETED",
  "DELIVERED",
  "PAID",
  "ACTIVE",
  "SHIPPED",
  "REJECTED",
  "CANCELLED",
  "FAILED",
  "SUSPENDED",
]);

/** `labels` : libellés propres au domaine (ex. ORDER_STATUS_LABELS de @/domains/commerce : « Expédiée », « Livrée »). */
export const BusinessStatus: React.FC<{ status?: string; labels?: Partial<Record<string, string>> }> = ({
  status,
  labels,
}) => {
  if (!status) return null;
  const key = status
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[\s-]+/g, "_");
  const mapped = FR_STATUS[key] ?? key;
  // Statut inconnu du StatusBadge : on affiche le libellé d'origine, lisible.
  const label =
    labels?.[key] ??
    FR_LABEL[key] ??
    (KNOWN_STATUSES.has(mapped)
      ? undefined
      : status
          .replace(/_/g, " ")
          .toLowerCase()
          .replace(/^\p{L}/u, (c) => c.toUpperCase()));
  return <StatusBadge status={mapped} label={label} />;
};

/** En-tête « Bonjour {prénom} 👋 ». */
export const OverviewGreeting: React.FC<{ name?: string; subtitle?: string; action?: React.ReactNode }> = ({
  name,
  subtitle = "Voici un aperçu de votre espace",
  action,
}) => (
  <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
    <div>
      <h2 className="text-[24px] font-extrabold leading-tight text-navy-900 sm:text-[28px]">
        Bonjour{name ? ` ${name}` : ""} <span aria-hidden="true">👋</span>
      </h2>
      <p className="mt-1 text-[14.5px] text-ink-600">{subtitle}</p>
    </div>
    {action && <div className="flex shrink-0 self-start sm:self-auto">{action}</div>}
  </div>
);
