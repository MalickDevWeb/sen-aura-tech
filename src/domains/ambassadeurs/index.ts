/**
 * Domaine AMBASSADEURS (futur ambassadors-service) : candidatures, matricules, prospects, commissions, retraits.
 * Règles pures, partagées par les écrans (portail ambassadeur, admin) et le faux serveur.
 */
import { availableBalance, withdrawalError, defineLifecycle, fcfa, shareOf, sumFcfa, type Fcfa } from "@/shared/domain";

/* ---------------- Matricule ---------------- */

export const MATRICULE_PATTERN = /^SAT-AMB-\d{4,}$/;

/** Prochain matricule libre : SAT-AMB-NNNN (numéro le plus haut + 1). Un matricule attribué ne change jamais. */
export function nextMatricule(existing: readonly (string | undefined | null)[]): string {
  const max = existing.reduce<number>((m, code) => {
    const n = /^SAT-AMB-(\d+)$/.exec(code || "")?.[1];
    return n ? Math.max(m, Number(n)) : m;
  }, 0);
  return `SAT-AMB-${String(max + 1).padStart(4, "0")}`;
}

/** Lien public de vérification / parrainage d'un ambassadeur (celui du QR code). */
export function ambassadorPath(matricule: string): string {
  return `/ambassadeurs?amb=${encodeURIComponent(matricule)}`;
}

/* ---------------- Candidature ---------------- */

export type ApplicationStatus = "EN_ATTENTE" | "VALIDE" | "REFUSE" | "COMPLEMENT_DEMANDE" | "SUSPENDU";

export const applicationLifecycle = defineLifecycle<ApplicationStatus>({
  EN_ATTENTE: ["VALIDE", "REFUSE", "COMPLEMENT_DEMANDE"],
  COMPLEMENT_DEMANDE: ["EN_ATTENTE", "VALIDE", "REFUSE"],
  VALIDE: ["SUSPENDU"],
  SUSPENDU: ["VALIDE"],
  REFUSE: [],
});

/** Seul un ambassadeur VALIDE agit (prospects, retraits) et apparaît « vérifié » sur la page publique. */
export const isActiveAmbassador = (status: ApplicationStatus | string) => status === "VALIDE";

/* ---------------- Prospects ---------------- */

export type ProspectStatus =
  "NOUVEAU" | "CONTACTE" | "PROPOSITION_ENVOYEE" | "NEGOCIATION" | "PROJET_SIGNE" | "PAYE" | "PERDU";

export const PROSPECT_STATUS_LABELS: Record<ProspectStatus, string> = {
  NOUVEAU: "Nouveau",
  CONTACTE: "Contacté",
  PROPOSITION_ENVOYEE: "Proposition envoyée",
  NEGOCIATION: "Négociation",
  PROJET_SIGNE: "Projet signé",
  PAYE: "Payé",
  PERDU: "Perdu",
};

/** « Projet signé » et « Payé » engagent de l'argent : réservés à l'administration. */
export const ADMIN_ONLY_PROSPECT_STATUSES: readonly ProspectStatus[] = ["PROJET_SIGNE", "PAYE"];

/** Statuts qu'un ambassadeur peut choisir lui-même (jamais une fois le projet signé ou payé). */
export function ambassadorSelectableStatuses(current: ProspectStatus): ProspectStatus[] {
  if (ADMIN_ONLY_PROSPECT_STATUSES.includes(current)) return [];
  return (Object.keys(PROSPECT_STATUS_LABELS) as ProspectStatus[]).filter(
    (s) => !ADMIN_ONLY_PROSPECT_STATUSES.includes(s),
  );
}

export function checkProspectStatusChange(
  current: ProspectStatus,
  next: ProspectStatus,
  byAdmin: boolean,
): string | null {
  if (byAdmin) return null;
  if (ADMIN_ONLY_PROSPECT_STATUSES.includes(next))
    return `Le statut « ${PROSPECT_STATUS_LABELS[next]} » est réservé à l'équipe SEN AURA TECH.`;
  if (ADMIN_ONLY_PROSPECT_STATUSES.includes(current))
    return "Ce projet est signé : seule l'équipe SEN AURA TECH peut encore le modifier.";
  return null;
}

/* ---------------- Commissions ---------------- */

export type CommissionStatus =
  "EN_ATTENTE_PAIEMENT_CLIENT" | "COMMISSION_VALIDEE" | "PAIEMENT_DEMANDE" | "PAYE" | "ANNULEE";

/** Commissions acquises (comptent dans le solde). */
export const EARNED_COMMISSION_STATUSES: readonly CommissionStatus[] = [
  "COMMISSION_VALIDEE",
  "PAIEMENT_DEMANDE",
  "PAYE",
];

/** Barème par défaut selon le montant signé (si l'ambassadeur n'a pas de taux personnel). */
export function defaultCommissionRate(projectAmountFCFA: number): number {
  const a = fcfa(projectAmountFCFA);
  return a >= 3_000_000 ? 20 : a >= 1_500_000 ? 15 : a >= 500_000 ? 12 : 10;
}

/** Montant de la commission (arrondi au FCFA). */
export function commissionAmount(projectAmountFCFA: number, ratePercent: number): Fcfa {
  return fcfa((fcfa(projectAmountFCFA) * Math.min(100, Math.max(0, ratePercent))) / 100);
}

/**
 * Effet d'un statut de prospect sur sa commission :
 * PROJET_SIGNE → commission créée « en attente du paiement client » ; PAYE → validée ; PERDU → annulée.
 */
export function commissionStatusAfter(
  prospect: ProspectStatus,
  current?: CommissionStatus,
): CommissionStatus | undefined {
  if (prospect === "PROJET_SIGNE") return current ?? "EN_ATTENTE_PAIEMENT_CLIENT";
  if (prospect === "PAYE") return !current || current === "EN_ATTENTE_PAIEMENT_CLIENT" ? "COMMISSION_VALIDEE" : current;
  if (prospect === "PERDU" && current === "EN_ATTENTE_PAIEMENT_CLIENT") return "ANNULEE";
  return current;
}

/* ---------------- Solde et retraits ---------------- */

export const MIN_AMBASSADOR_PAYOUT_FCFA = 5000;

export interface AmbassadorBalance {
  totalEarnedFCFA: Fcfa;
  pendingFCFA: Fcfa;
  paidFCFA: Fcfa;
  requestedFCFA: Fcfa;
  availableForWithdrawalFCFA: Fcfa;
}

/** Solde = commissions acquises − retraits payés − retraits demandés. */
export function ambassadorBalance(
  commissions: readonly { commissionAmountFCFA: number; status: CommissionStatus | string }[],
  payouts: readonly { amountFCFA: number; status: string }[],
): AmbassadorBalance {
  const totalEarnedFCFA = sumFcfa(
    commissions
      .filter((c) => (EARNED_COMMISSION_STATUSES as readonly string[]).includes(c.status))
      .map((c) => c.commissionAmountFCFA),
  );
  const pendingFCFA = sumFcfa(
    commissions.filter((c) => c.status === "EN_ATTENTE_PAIEMENT_CLIENT").map((c) => c.commissionAmountFCFA),
  );
  const paidFCFA = sumFcfa(payouts.filter((p) => p.status === "PAYE").map((p) => p.amountFCFA));
  const requestedFCFA = sumFcfa(payouts.filter((p) => p.status === "EN_ATTENTE").map((p) => p.amountFCFA));
  return {
    totalEarnedFCFA,
    pendingFCFA,
    paidFCFA,
    requestedFCFA,
    availableForWithdrawalFCFA: availableBalance(totalEarnedFCFA, paidFCFA, requestedFCFA),
  };
}

/** `minimum` : réglage de l'admin (Paramètres → Commissions → Retraits), sinon MIN_AMBASSADOR_PAYOUT_FCFA. */
export function checkAmbassadorPayout(
  amount: number,
  balance: number,
  minimum: number = MIN_AMBASSADOR_PAYOUT_FCFA,
): string | null {
  return withdrawalError(amount, balance, minimum);
}

/** Projection de gain affichée dans le simulateur public (même barème que les vraies commissions). */
export function simulateCommission(projectAmountFCFA: number): { ratePercent: number; amountFCFA: Fcfa } {
  const ratePercent = defaultCommissionRate(projectAmountFCFA);
  return { ratePercent, amountFCFA: shareOf(projectAmountFCFA, ratePercent) };
}
