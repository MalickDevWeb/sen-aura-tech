/** Types, constantes et messages d'erreur partagés de l'espace Prestataire Pro. */
import type {
  ProEarningsDTO,
  ProMissionDTO,
  ProMissionStatus,
  ProPayoutDTO,
  ProPayoutInput,
} from "@/services/api/contract/domains/workspace";
import type { ApiResult } from "@/services/api/transport/types";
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

export type Feedback = { tone: "success" | "error"; text: string } | null;

/** Message affiché quand le serveur refuse l'accès (profil Prestataire Pro non actif). */
export const PRO_FORBIDDEN_MESSAGE =
  "Accès réservé aux prestataires pro actifs : votre profil Prestataire doit être validé par l'équipe SEN AURA TECH.";

/** Message d'erreur lisible d'un appel refusé (403 = profil non actif, sauf message explicite du serveur). */
export const proErrorMessage = (res: ApiResult<unknown>, fallback: string) =>
  res.status === 401
    ? "Votre session a expiré : reconnectez-vous."
    : res.error || (res.status === 403 ? PRO_FORBIDDEN_MESSAGE : fallback);

export const EMPTY_EARNINGS: ProEarningsDTO = {
  totalEarnedFCFA: 0,
  paidOutFCFA: 0,
  pendingPayoutFCFA: 0,
  availableBalanceFCFA: 0,
};

export type PayoutResult = { ok: true; payout: ProPayoutDTO } | { ok: false; error: string; fieldErrors?: FieldErrors };
