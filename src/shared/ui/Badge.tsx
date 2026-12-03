import React from "react";

export type BadgeTone = "neutral" | "navy" | "gold" | "success" | "warning" | "danger" | "info";

const TONES: Record<BadgeTone, string> = {
  neutral: "bg-ink-100 text-ink-700",
  navy: "bg-navy-900 text-on-strong",
  gold: "bg-gold-100 text-gold-800",
  success: "bg-[#dcfce7] text-[#166534]",
  warning: "bg-gold-100 text-gold-800",
  danger: "bg-[#fee2e2] text-[#991b1b]",
  info: "bg-navy-50 text-navy-700",
};

export const Badge: React.FC<{ tone?: BadgeTone; className?: string; children: React.ReactNode }> = ({
  tone = "neutral",
  className = "",
  children,
}) => (
  <span
    className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${TONES[tone]} ${className}`}
  >
    {children}
  </span>
);

/** Statuts métier (commandes, devis, missions, paiements…) → couleur + libellé FR. */
const STATUS: Record<string, { tone: BadgeTone; label: string }> = {
  PENDING: { tone: "warning", label: "En attente" },
  NEW: { tone: "warning", label: "Nouveau" },
  IN_PROGRESS: { tone: "info", label: "En cours" },
  PROCESSING: { tone: "info", label: "En traitement" },
  ACCEPTED: { tone: "success", label: "Accepté" },
  APPROVED: { tone: "success", label: "Validé" },
  VALIDATED: { tone: "success", label: "Validé" },
  COMPLETED: { tone: "success", label: "Terminé" },
  DELIVERED: { tone: "success", label: "Livré" },
  PAID: { tone: "success", label: "Payé" },
  ACTIVE: { tone: "success", label: "Actif" },
  SHIPPED: { tone: "info", label: "Expédié" },
  REJECTED: { tone: "danger", label: "Refusé" },
  CANCELLED: { tone: "danger", label: "Annulé" },
  FAILED: { tone: "danger", label: "Échec" },
  SUSPENDED: { tone: "danger", label: "Suspendu" },
  // Statuts en français renvoyés par l'API
  EN_ATTENTE: { tone: "warning", label: "En attente" },
  NOUVEAU: { tone: "warning", label: "Nouveau" },
  EN_COURS: { tone: "info", label: "En cours" },
  PROPOSITION_ENVOYEE: { tone: "info", label: "Proposition envoyée" },
  VALIDE: { tone: "success", label: "Validé" },
  VALIDÉ: { tone: "success", label: "Validé" },
  ACCEPTE: { tone: "success", label: "Accepté" },
  ACCEPTÉ: { tone: "success", label: "Accepté" },
  SIGNE: { tone: "success", label: "Signé" },
  SIGNÉ: { tone: "success", label: "Signé" },
  PAYE: { tone: "success", label: "Payé" },
  PAYÉ: { tone: "success", label: "Payé" },
  PAYEE: { tone: "success", label: "Payée" },
  LIVRE: { tone: "success", label: "Livré" },
  LIVRÉ: { tone: "success", label: "Livré" },
  TERMINE: { tone: "success", label: "Terminé" },
  TERMINÉ: { tone: "success", label: "Terminé" },
  ACTIF: { tone: "success", label: "Actif" },
  ESSAI_GRATUIT: { tone: "info", label: "Essai gratuit" },
  REFUSE: { tone: "danger", label: "Refusé" },
  REFUSÉ: { tone: "danger", label: "Refusé" },
  ANNULE: { tone: "danger", label: "Annulé" },
  ANNULÉ: { tone: "danger", label: "Annulé" },
  SUSPENDU: { tone: "danger", label: "Suspendu" },
};

export const StatusBadge: React.FC<{ status: string; label?: string; className?: string }> = ({
  status,
  label,
  className,
}) => {
  const s = STATUS[status?.toUpperCase?.()] ?? { tone: "neutral" as BadgeTone, label: status };
  return (
    <Badge tone={s.tone} className={className}>
      {label ?? s.label}
    </Badge>
  );
};
