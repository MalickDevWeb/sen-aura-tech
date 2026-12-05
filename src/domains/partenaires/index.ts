/**
 * Domaine PARTENAIRES (futur partners-service) : projets apportés par un partenaire et sa commission.
 * Règles pures, partagées par la page du programme et l'administration (mêmes règles que le serveur).
 */
import { defineLifecycle } from "@/shared/domain";

/* ---------------- Barème de commission (BaremePartenaire) ---------------- */

/**
 * Taux apporteur selon le montant signé (FCFA), comme le barème du serveur : une tranche s'applique dès que son seuil
 * est atteint. 10 % sous 100 000, 12 % sous 500 000, 15 % sous 1 M, 20 % à partir de 1 M.
 */
export const PARTNER_COMMISSION_TIERS = [
  { upTo: 100_000, rate: 10, label: "Moins de" },
  { upTo: 500_000, rate: 12, label: "Moins de" },
  { upTo: 1_000_000, rate: 15, label: "Moins de" },
  { upTo: Infinity, rate: 20, label: "À partir de" },
] as const;

/** Commission du barème pour un montant de projet (arrondie au franc inférieur, comme le serveur). */
export function partnerCommissionFor(amountFcfa: number): { rate: number; amount: number } {
  const tier =
    PARTNER_COMMISSION_TIERS.find((t) => amountFcfa < t.upTo) ??
    PARTNER_COMMISSION_TIERS[PARTNER_COMMISSION_TIERS.length - 1];
  return { rate: tier.rate, amount: Math.floor((amountFcfa * tier.rate) / 100) };
}

/* ---------------- Cycle d'un projet ---------------- */

export type PartnerProjectStatus = "EN_COURS" | "LIVRE" | "PAYE" | "ANNULE";

export const PARTNER_PROJECT_STATUS_LABELS: Record<PartnerProjectStatus, string> = {
  EN_COURS: "En cours",
  LIVRE: "Livré",
  PAYE: "Payé",
  ANNULE: "Annulé",
};

/**
 * EN_COURS → LIVRE → PAYE, sans retour ni saut (PAYE rend la commission acquise) ; EN_COURS ou LIVRE → ANNULE (devis
 * d'origine annulé, client qui ne paie jamais : décision de l'admin) abandonne la commission prévisionnelle ou en
 * attente. PAYE et ANNULE sont finaux.
 */
export const partnerProjectLifecycle = defineLifecycle<PartnerProjectStatus>({
  EN_COURS: ["LIVRE", "ANNULE"],
  LIVRE: ["PAYE", "ANNULE"],
  PAYE: [],
  ANNULE: [],
});

export const PARTNER_PROJECT_TRANSITION_REFUSED = "Ce changement de statut n'est pas permis pour ce projet.";

/** Étape suivante d'un projet (null s'il est payé ou annulé). */
export function nextPartnerProjectStatus(current: PartnerProjectStatus): PartnerProjectStatus | null {
  return partnerProjectLifecycle.next(current).find((s) => s !== "ANNULE") ?? null;
}

export const PARTNER_ANONYMIZED_MESSAGE = "Cette fiche a été anonymisée (compte supprimé) et ne peut plus changer.";
export const PARTNER_DELETED_LABEL = "Compte supprimé";

/** Fiche anonymisée (compte supprimé) : plus aucun changement de statut. */
export const isAnonymizedPartner = (p: { anonymizedAt?: string | null }) => !!p.anonymizedAt;

/* ---------------- Fiche partenaire (cycle du statut) ---------------- */

export type PartnerStatus = "EN_ATTENTE" | "VALIDE" | "REFUSE" | "SUSPENDU";

/**
 * EN_ATTENTE → VALIDE | REFUSE ; VALIDE → SUSPENDU | EN_ATTENTE ; SUSPENDU → VALIDE | EN_ATTENTE ; REFUSE est final
 * (le candidat dépose une nouvelle candidature). Redemander le statut courant ne change rien.
 */
export const partnerLifecycle = defineLifecycle<PartnerStatus>({
  EN_ATTENTE: ["VALIDE", "REFUSE"],
  VALIDE: ["SUSPENDU", "EN_ATTENTE"],
  SUSPENDU: ["VALIDE", "EN_ATTENTE"],
  REFUSE: [],
});

export const PARTNER_TRANSITION_REFUSED =
  "Ce changement de statut n'est pas permis pour cette fiche (une fiche refusée est définitive ; seule une fiche validée peut être suspendue).";

/** Changement de statut d'une fiche : null s'il est permis (ou sans effet), sinon le message 409 du contrat. */
export function checkPartnerTransition(
  partner: { status: PartnerStatus; anonymizedAt?: string | null },
  to: PartnerStatus,
): string | null {
  if (isAnonymizedPartner(partner)) return PARTNER_ANONYMIZED_MESSAGE;
  return partner.status === to || partnerLifecycle.can(partner.status, to) ? null : PARTNER_TRANSITION_REFUSED;
}
