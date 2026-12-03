/**
 * Domaine PARTENAIRES (futur partners-service) : projets apportés par un partenaire et sa commission.
 * Règles pures, partagées par la page du programme, l'administration et le faux serveur.
 */
import { defineLifecycle } from "@/shared/domain";

/* ---------------- Barème de commission (BaremePartenaire) ---------------- */

/** Taux apporteur selon le montant signé (FCFA) : 10 % jusqu'à 100 000, 12 % jusqu'à 500 000, 15 % jusqu'à 1 M, 20 % au-delà. */
export const PARTNER_COMMISSION_TIERS = [
  { upTo: 100_000, rate: 10, label: "Jusqu'à" },
  { upTo: 500_000, rate: 12, label: "Jusqu'à" },
  { upTo: 1_000_000, rate: 15, label: "Jusqu'à" },
  { upTo: Infinity, rate: 20, label: "Au-delà de" },
] as const;

/** Commission du barème pour un montant de projet (arrondie au franc). */
export function partnerCommissionFor(amountFcfa: number): { rate: number; amount: number } {
  const tier =
    PARTNER_COMMISSION_TIERS.find((t) => amountFcfa <= t.upTo) ??
    PARTNER_COMMISSION_TIERS[PARTNER_COMMISSION_TIERS.length - 1];
  return { rate: tier.rate, amount: Math.round((amountFcfa * tier.rate) / 100) };
}

/* ---------------- Cycle d'un projet ---------------- */

export type PartnerProjectStatus = "EN_COURS" | "LIVRE" | "PAYE";

export const PARTNER_PROJECT_STATUS_LABELS: Record<PartnerProjectStatus, string> = {
  EN_COURS: "En cours",
  LIVRE: "Livré",
  PAYE: "Payé",
};

/** EN_COURS → LIVRE → PAYE, sans retour ni saut (PAYE rend la commission acquise). */
export const partnerProjectLifecycle = defineLifecycle<PartnerProjectStatus>({
  EN_COURS: ["LIVRE"],
  LIVRE: ["PAYE"],
  PAYE: [],
});

export const PARTNER_PROJECT_TRANSITION_REFUSED = "Ce changement de statut n'est pas permis pour ce projet.";

/** Étape suivante d'un projet (null s'il est payé). */
export function nextPartnerProjectStatus(current: PartnerProjectStatus): PartnerProjectStatus | null {
  return partnerProjectLifecycle.next(current)[0] ?? null;
}
