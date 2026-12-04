/** Équipe : libellés français (modules, statuts), tons des badges et formats de dates. */
import type { DelegationStatus } from "@/services/api/contract/domains/equipe";
import type { BadgeTone } from "@/shared/ui";

/** Modules du catalogue (préfixe de la ressource) → libellé de groupe dans la grille. */
export const MODULE_LABELS: Record<string, string> = {
  abonnements: "Abonnements",
  academy: "Academy",
  ambassadeurs: "Ambassadeurs",
  avis: "Avis",
  commerce: "Boutique",
  contenu: "Contenu du site",
  devis: "Devis",
  documents: "Documents",
  identite: "Comptes et équipe",
  paiements: "Paiements",
  partenaires: "Partenaires",
  plateforme: "Plateforme",
  prestations: "Interventions",
  support: "Support",
  techniques: "Messages",
};

export const DELEGATION_STATUS: Record<DelegationStatus, { label: string; tone: BadgeTone }> = {
  ACTIVE: { label: "Active", tone: "success" },
  SUSPENDUE: { label: "Suspendue", tone: "warning" },
  RETIREE: { label: "Retirée", tone: "danger" },
  EXPIREE: { label: "Expirée", tone: "neutral" },
};

/** « 4 déc. 2026 » ; vide → « sans limite ». */
export const shortDate = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" }) : "sans limite";

/** Valeur d'un champ date (AAAA-MM-JJ) → fin de journée ISO (la délégation vaut toute la journée choisie). */
export const endOfDay = (day: string) => (day ? new Date(`${day}T23:59:59`).toISOString() : undefined);

/** ISO → valeur d'un champ date (AAAA-MM-JJ, heure locale). */
export const toDayInput = (iso?: string | null) => {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

/** Demain (borne basse du champ « date de fin »). */
export const tomorrowInput = () => toDayInput(new Date(Date.now() + 86400000).toISOString());
