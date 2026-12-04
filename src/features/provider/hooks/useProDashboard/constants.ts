/** Types, constantes et messages d'erreur partagés de l'espace Prestataire Pro. */
import type {
  ProEarningsDTO,
  ProMissionDTO,
  ProMissionStatus,
  ProPayoutDTO,
  ProPayoutInput,
} from "@/services/api/contract/domains/workspace";
import type { ApiResult } from "@/services/api";
import type { FieldErrors } from "@/shared/validation";

export type MissionStatus = ProMissionStatus;
export type Mission = ProMissionDTO;
export type PayoutMethod = ProPayoutInput["paymentMethod"];

export const ACTIVE_STATUSES: MissionStatus[] = ["ACCEPTEE", "EN_ROUTE", "SUR_SITE", "TRAVAUX_EN_COURS"];

/** Villes et quartiers proposés pour les zones d'intervention. */
export const AVAILABLE_REGIONS = [
  "Dakar",
  "Almadies",
  "Plateau",
  "Sacré-Cœur",
  "Yoff",
  "Grand Yoff",
  "Ouakam",
  "Guédiawaye",
  "Pikine",
  "Rufisque",
  "Diamniadio",
  "Thiès",
  "Mbour",
  "Saly",
  "Saint-Louis",
  "Kaolack",
  "Touba",
  "Ziguinchor",
];

/** `subscription` : le message propose le lien « Mon abonnement » (fiche suspendue, en attente ou abonnement échu). */
export type Feedback = { tone: "success" | "error"; text: string; subscription?: boolean } | null;

/** Message affiché quand le serveur refuse l'accès (profil Prestataire Pro non actif). */
export const PRO_FORBIDDEN_MESSAGE =
  "Accès réservé aux prestataires pro actifs : votre profil Prestataire doit être validé par l'équipe SEN AURA TECH.";

/** Message d'erreur lisible d'un appel refusé (403 = profil non actif, sauf message explicite du serveur). */
export const proErrorMessage = (res: ApiResult<unknown>, fallback: string) =>
  res.status === 401
    ? "Votre session a expiré : reconnectez-vous."
    : res.error || (res.status === 403 ? PRO_FORBIDDEN_MESSAGE : fallback);

/**
 * Refus d'accepter une mission parce que la fiche n'est pas active (403 FICHE_INACTIVE, ou profil en attente
 * PRO_PENDING) : message clair et lien vers l'abonnement. Sinon le message ordinaire du serveur.
 */
export function acceptFailureFeedback(res: ApiResult<unknown>): Feedback {
  const code = (res.data as { code?: string } | null)?.code;
  const fiche =
    res.status === 403 && (code === "FICHE_INACTIVE" || /fiche Marketplace est suspendue/.test(res.error || ""));
  if (!fiche && (res.status !== 403 || code !== "PRO_PENDING")) {
    return { tone: "error", text: proErrorMessage(res, "La mission n'a pas pu être acceptée.") };
  }
  return {
    tone: "error",
    subscription: true,
    text: fiche
      ? "Votre fiche Marketplace est suspendue ou en attente : vous ne pouvez pas accepter de mission pour le moment. " +
        "Vérifiez votre abonnement (formule en cours, paiement de renouvellement) pour être de nouveau visible et accepter des missions."
      : res.error || PRO_FORBIDDEN_MESSAGE,
  };
}

export const EMPTY_EARNINGS: ProEarningsDTO = {
  totalEarnedFCFA: 0,
  paidOutFCFA: 0,
  pendingPayoutFCFA: 0,
  availableBalanceFCFA: 0,
};

export type PayoutResult = { ok: true; payout: ProPayoutDTO } | { ok: false; error: string; fieldErrors?: FieldErrors };
