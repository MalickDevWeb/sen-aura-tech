/**
 * Domaine PRESTATIONS (futur services-service) : missions des prestataires, réservations depuis la marketplace,
 * portefeuille du prestataire. Règles pures, partagées par les écrans et le faux serveur.
 */
import { availableBalance, withdrawalError, defineLifecycle, fcfa, sumFcfa, type Fcfa } from "@/shared/domain";

/* ---------------- Missions ---------------- */

/** Statut vu par le prestataire (DISPONIBLE = ouverte, pas encore acceptée). */
export type MissionStatus =
  "DISPONIBLE" | "ACCEPTEE" | "EN_ROUTE" | "SUR_SITE" | "TRAVAUX_EN_COURS" | "TERMINEE" | "ANNULEE";

export const MISSION_STATUS_LABELS: Record<MissionStatus, string> = {
  DISPONIBLE: "Disponible",
  ACCEPTEE: "Acceptée",
  EN_ROUTE: "En route",
  SUR_SITE: "Sur site",
  TRAVAUX_EN_COURS: "Travaux en cours",
  TERMINEE: "Terminée",
  ANNULEE: "Annulée",
};

/** Le prestataire avance d'une étape à la fois, dans cet ordre (jamais de retour, jamais de saut). */
export const missionLifecycle = defineLifecycle<MissionStatus>({
  DISPONIBLE: ["ACCEPTEE"],
  ACCEPTEE: ["EN_ROUTE", "ANNULEE"],
  EN_ROUTE: ["SUR_SITE"],
  SUR_SITE: ["TRAVAUX_EN_COURS"],
  TRAVAUX_EN_COURS: ["TERMINEE"],
  TERMINEE: [],
  ANNULEE: [],
});

/** Étape suivante attendue (null si la mission est close ou pas encore acceptée). */
export function nextMissionStep(current: MissionStatus): MissionStatus | null {
  if (current === "DISPONIBLE") return null;
  return missionLifecycle.next(current).find((s) => s !== "ANNULEE") ?? null;
}

/** Vérifie la déclaration d'une étape : `null` si permise, sinon le message. */
export function checkMissionStep(current: MissionStatus, next: MissionStatus): string | null {
  if (current === "DISPONIBLE") return "Acceptez d'abord cette mission avant de déclarer son avancement.";
  if (missionLifecycle.isFinal(current)) return "Cette mission est close : son statut ne peut plus changer.";
  const expected = nextMissionStep(current);
  if (next !== expected) {
    return `Étape refusée : la mission est « ${MISSION_STATUS_LABELS[current]} », l'étape suivante attendue est « ${expected ? MISSION_STATUS_LABELS[expected] : "—"} ».`;
  }
  return null;
}

/** Le téléphone du client n'est montré qu'au prestataire qui a accepté la mission (et à l'admin). */
export function clientPhoneVisible(opts: { admin: boolean; assignedToViewer: boolean; accepted: boolean }): boolean {
  return opts.admin || (opts.assignedToViewer && opts.accepted);
}

/** Rapport de fin obligatoire pour clôturer une mission. */
export const MIN_REPORT_LENGTH = 10;

/* ---------------- Réservations (marketplace) ---------------- */

export type BookingStatus = "EN_ATTENTE" | "CONFIRMEE" | "EN_COURS" | "TERMINEE" | "ANNULEE";

export const BOOKING_STATUS_LABELS: Record<BookingStatus, string> = {
  EN_ATTENTE: "À confirmer",
  CONFIRMEE: "Confirmée",
  EN_COURS: "En cours",
  TERMINEE: "Terminée",
  ANNULEE: "Annulée",
};

/** Le prestataire réservé confirme ou refuse, puis démarre et termine. */
export const bookingLifecycle = defineLifecycle<BookingStatus>({
  EN_ATTENTE: ["CONFIRMEE", "ANNULEE"],
  CONFIRMEE: ["EN_COURS", "ANNULEE"],
  EN_COURS: ["TERMINEE"],
  TERMINEE: [],
  ANNULEE: [],
});

export function checkBookingChange(current: BookingStatus, next: BookingStatus): string | null {
  if (bookingLifecycle.can(current, next)) return null;
  return `Changement refusé : la réservation est « ${BOOKING_STATUS_LABELS[current]} » et ne peut pas passer à « ${BOOKING_STATUS_LABELS[next]} ».`;
}

/** Un client ne réserve pas deux fois le même créneau chez le même prestataire (hors réservations annulées). */
export function isDuplicateBooking(
  existing: readonly { clientId: string; proId: string; date: string; time: string; status: BookingStatus | string }[],
  candidate: { clientId: string; proId: string; date: string; time: string },
): boolean {
  return existing.some(
    (b) =>
      b.clientId === candidate.clientId &&
      b.proId === candidate.proId &&
      b.date === candidate.date &&
      b.time === candidate.time &&
      b.status !== "ANNULEE",
  );
}

/* ---------------- Portefeuille du prestataire ---------------- */

export const PRO_PAYOUT_LIMITS = { minFCFA: 5000, maxFCFA: 5_000_000 } as const;

export type PayoutStatus = "EN_ATTENTE" | "PAYE" | "REJETE";

export interface ProEarnings {
  totalEarnedFCFA: Fcfa;
  paidOutFCFA: Fcfa;
  pendingPayoutFCFA: Fcfa;
  availableBalanceFCFA: Fcfa;
}

/** Gains = missions terminées ; solde = gagné − versé − retraits en attente (les retraits rejetés ne comptent pas). */
export function proEarnings(
  completedMissionRewards: readonly number[],
  payouts: readonly { amountFCFA: number; status: PayoutStatus | string }[],
): ProEarnings {
  const totalEarnedFCFA = sumFcfa(completedMissionRewards);
  const paid = sumFcfa(payouts.filter((p) => p.status === "PAYE").map((p) => p.amountFCFA));
  const pending = sumFcfa(payouts.filter((p) => p.status === "EN_ATTENTE").map((p) => p.amountFCFA));
  return {
    totalEarnedFCFA,
    paidOutFCFA: fcfa(paid + pending),
    pendingPayoutFCFA: pending,
    availableBalanceFCFA: availableBalance(totalEarnedFCFA, paid, pending),
  };
}

/** Demande de retrait du prestataire : minimum, maximum par demande, plafond au solde. */
/** `minimum` : réglage de l'admin (Paramètres → Commissions → Retraits), sinon PRO_PAYOUT_LIMITS.minFCFA. */
export function checkProPayout(
  amount: number,
  balance: number,
  minimum: number = PRO_PAYOUT_LIMITS.minFCFA,
): string | null {
  if (fcfa(amount) > PRO_PAYOUT_LIMITS.maxFCFA)
    return `Montant maximum par demande : ${PRO_PAYOUT_LIMITS.maxFCFA.toLocaleString("fr-FR")} FCFA.`;
  return withdrawalError(amount, balance, minimum);
}
