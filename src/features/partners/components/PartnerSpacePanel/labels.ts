import { PAYOUT_METHODS, type PartnerProjectDTO } from "@/services/api/contract/domains/quotes";

export const METHOD_LABEL: Record<(typeof PAYOUT_METHODS)[number], string> = {
  WAVE: "Wave",
  ORANGE_MONEY: "Orange Money",
  VIREMENT: "Virement bancaire",
};
export const PROJECT_STATUS: Record<PartnerProjectDTO["status"], string> = {
  EN_COURS: "En cours",
  LIVRE: "Livré",
  PAYE: "Payé",
};
export const fmtDate = (iso?: string) =>
  iso ? new Date(iso).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" }) : "—";

/** Partie affichée par l'Espace Partenaire (menu). */
export type PartnerSection = "overview" | "badge" | "projects" | "payouts";
