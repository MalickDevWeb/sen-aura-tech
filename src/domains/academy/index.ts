/**
 * Domaine ACADEMY (futur academy-service) : formations, inscriptions, progression, certificats, honoraires formateurs.
 * Règles pures, partagées par les écrans (Academy, espace formateur, admin) et le faux serveur.
 */
import { availableBalance, withdrawalError, defineLifecycle, fcfa, shareOf, sumFcfa, type Fcfa } from "@/shared/domain";

/** Part du prix d'une inscription payée reversée au formateur (le reste revient à la plateforme). */
export const TRAINER_SHARE_PERCENT = 70;
export const MIN_TRAINER_PAYOUT_FCFA = 5000;

/* ---------------- Inscriptions ---------------- */

export type EnrollmentPaymentStatus = "GRATUIT" | "EN_ATTENTE" | "PAYE" | "ANNULE";

/** Une formation payante démarre « en attente » (jamais de faux « payé ») ; une gratuite est acquise tout de suite. */
export function initialEnrollmentStatus(coursePriceFCFA: number): "EN_ATTENTE" | "GRATUIT" {
  return fcfa(coursePriceFCFA) > 0 ? "EN_ATTENTE" : "GRATUIT";
}

/** Seul l'admin confirme un paiement (Wave / Orange Money réglés hors site) ou annule. */
export const enrollmentPaymentLifecycle = defineLifecycle<EnrollmentPaymentStatus>({
  EN_ATTENTE: ["PAYE", "ANNULE"],
  PAYE: [],
  GRATUIT: [],
  ANNULE: [],
});

/** L'apprenant a-t-il accès au contenu ? */
export const hasCourseAccess = (status: EnrollmentPaymentStatus | string) => status === "PAYE" || status === "GRATUIT";

/* ---------------- Progression et certificat ---------------- */

export function checkProgressChange(progressPercent: number, certificateId?: string | null): string | null {
  if (certificateId) return "Certificat déjà délivré : la progression ne peut plus être modifiée.";
  if (!Number.isInteger(progressPercent) || progressPercent < 0 || progressPercent > 100) return "La progression doit être un entier entre 0 et 100.";
  return null;
}

/** Certificat délivré seulement à 100 %, une seule fois. */
export function checkCertificateIssue(progressPercent: number, certificateId?: string | null): string | null {
  if (certificateId) return `Certificat déjà délivré (${certificateId}).`;
  if (progressPercent < 100) return `Formation non terminée (${progressPercent} %) : le certificat ne peut être délivré qu'à 100 %.`;
  return null;
}

export const CERTIFICATE_PATTERN = /^SAT-CERT-\d{4}-\d{4,}$/;

/** Numéro unique SAT-CERT-<année>-<NNNN> (numéro le plus haut de l'année + 1, à partir de 0101). */
export function nextCertificateNumber(existing: readonly (string | null | undefined)[], year = new Date().getFullYear()): string {
  const max = existing.reduce<number>((m, id) => {
    const match = /^SAT-CERT-(\d{4})-(\d+)$/.exec(id || "");
    return match && Number(match[1]) === year ? Math.max(m, Number(match[2])) : m;
  }, 100);
  return `SAT-CERT-${year}-${String(max + 1).padStart(4, "0")}`;
}

/** Une formation avec des inscrits ne se supprime pas : on la repasse en brouillon. */
export function checkCourseDeletion(enrolledCount: number): string | null {
  return enrolledCount > 0
    ? `${enrolledCount} apprenant${enrolledCount > 1 ? "s sont inscrits" : " est inscrit"} à cette formation : passez-la en brouillon plutôt que de la supprimer.`
    : null;
}

/* ---------------- Honoraires du formateur ---------------- */

export interface TrainerEarnings {
  sharePercent: number;
  totalEarnedFCFA: Fcfa;
  pendingFCFA: Fcfa;
  paidOutFCFA: Fcfa;
  requestedFCFA: Fcfa;
  availableBalanceFCFA: Fcfa;
}

/**
 * Honoraires = 70 % des inscriptions payées ; « à venir » = 70 % des inscriptions en attente de paiement.
 * Solde = acquis − versé − demandé.
 */
export function trainerEarnings(
  enrollments: readonly { coursePriceFCFA: number; paymentStatus: EnrollmentPaymentStatus | string }[],
  payouts: readonly { amountFCFA: number; status: string }[],
  sharePercent = TRAINER_SHARE_PERCENT
): TrainerEarnings {
  const totalEarnedFCFA = sumFcfa(enrollments.filter((e) => e.paymentStatus === "PAYE").map((e) => shareOf(e.coursePriceFCFA, sharePercent)));
  const pendingFCFA = sumFcfa(enrollments.filter((e) => e.paymentStatus === "EN_ATTENTE").map((e) => shareOf(e.coursePriceFCFA, sharePercent)));
  const paidOutFCFA = sumFcfa(payouts.filter((p) => p.status === "PAYE").map((p) => p.amountFCFA));
  const requestedFCFA = sumFcfa(payouts.filter((p) => p.status === "EN_ATTENTE").map((p) => p.amountFCFA));
  return { sharePercent, totalEarnedFCFA, pendingFCFA, paidOutFCFA, requestedFCFA, availableBalanceFCFA: availableBalance(totalEarnedFCFA, paidOutFCFA, requestedFCFA) };
}

/** `minimum` : réglage de l'admin (Paramètres → Commissions → Retraits), sinon MIN_TRAINER_PAYOUT_FCFA. */
export function checkTrainerPayout(amount: number, balance: number, minimum: number = MIN_TRAINER_PAYOUT_FCFA): string | null {
  return withdrawalError(amount, balance, minimum);
}
