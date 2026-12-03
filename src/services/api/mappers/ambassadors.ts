/**
 * Mappeurs du Programme Ambassadeurs : candidatures, prospects, commissions, retraits, fiche, carte publique,
 * classement et statistiques. Contrat : contract/types.ts (formes de base) et contract/domains/ambassadors.ts.
 */
import type {
  AmbassadorApplicationDTO,
  AmbassadorCommissionDTO,
  AmbassadorPayoutDTO,
  AmbassadorProspectDTO,
} from "../contract/types";
import type {
  AmbassadorCommissionSummaryDTO,
  AmbassadorLeaderboardRowDTO,
  AmbassadorMeDTO,
  AmbassadorPublicCardDTO,
  AmbassadorStatsDTO,
} from "../contract/domains/ambassadors";
import { f, mapper, type Field } from "./core";

/* ---------------- Valeurs fermées (un statut inconnu devient l'état neutre) ---------------- */

/** Candidature illisible → EN_ATTENTE (jamais un faux « validé »). */
export const APPLICATION_STATUSES: readonly AmbassadorApplicationDTO["status"][] = [
  "EN_ATTENTE",
  "VALIDE",
  "REFUSE",
  "COMPLEMENT_DEMANDE",
  "SUSPENDU",
];
/** Étape illisible → NOUVEAU (jamais un faux « signé » ou « payé »). */
export const PROSPECT_STATUSES: readonly AmbassadorProspectDTO["status"][] = [
  "NOUVEAU",
  "CONTACTE",
  "PROPOSITION_ENVOYEE",
  "NEGOCIATION",
  "PROJET_SIGNE",
  "PAYE",
  "PERDU",
];
/** Commission illisible → EN_ATTENTE_PAIEMENT_CLIENT : elle ne compte pas comme acquise. */
export const COMMISSION_STATUSES: readonly AmbassadorCommissionDTO["status"][] = [
  "EN_ATTENTE_PAIEMENT_CLIENT",
  "COMMISSION_VALIDEE",
  "PAIEMENT_DEMANDE",
  "PAYE",
  "ANNULEE",
];
/** Retrait illisible → EN_ATTENTE (jamais un faux « versé »). */
export const PAYOUT_STATUSES: readonly AmbassadorPayoutDTO["status"][] = ["EN_ATTENTE", "PAYE", "REJETE"];
const CARD_STATUSES: readonly AmbassadorPublicCardDTO["status"][] = ["ACTIF", "INACTIF"];

/* ---------------- Candidatures ---------------- */

export const toAmbassadorApplication = mapper<AmbassadorApplicationDTO>({
  id: f.str(),
  ambassadorCode: f.optStr(),
  fullName: f.str(),
  email: f.str(),
  phone: f.str(),
  country: f.str(),
  city: f.str(),
  profession: f.str(),
  experience: f.optStr(),
  skills: f.optStrList(),
  cvUrl: f.optStr(),
  linkedinUrl: f.optStr(),
  portfolioUrl: f.optStr(),
  githubUrl: f.optStr(),
  avatarUrl: f.optStr(),
  contactDomains: f.optStrList(),
  socialNetworks: f.optStrRecord(),
  motivation: f.optStr(),
  commissionRatePercent: f.optNum(),
  tier: f.optStr(),
  status: f.oneOf(APPLICATION_STATUSES, "EN_ATTENTE"),
  feedbackNotes: f.optStr(),
  validatedAt: f.optDate(),
  createdAt: f.date(),
  updatedAt: f.optDate(),
});

/* ---------------- Prospects ---------------- */

export const toAmbassadorProspect = mapper<AmbassadorProspectDTO>({
  id: f.str(),
  ambassadorId: f.str(),
  ambassadorName: f.optStr(),
  ambassadorCode: f.optStr(),
  companyName: f.str(),
  contactName: f.str(),
  phone: f.str(),
  email: f.optStr(),
  sector: f.optStr(),
  city: f.optStr(),
  clientNeed: f.optStr(),
  estimatedBudgetFCFA: f.num(),
  source: f.optStr(),
  notes: f.optStr(),
  status: f.oneOf(PROSPECT_STATUSES, "NOUVEAU"),
  createdAt: f.date(),
  updatedAt: f.optDate(),
});

/* ---------------- Commissions et retraits ---------------- */

export const toAmbassadorCommission = mapper<AmbassadorCommissionDTO>({
  id: f.str(),
  ambassadorId: f.str(),
  ambassadorName: f.optStr(),
  prospectId: f.optStr(),
  projectName: f.optStr(),
  clientName: f.optStr(),
  projectAmountFCFA: f.num(),
  commissionRatePercent: f.num(),
  commissionAmountFCFA: f.num(),
  status: f.oneOf(COMMISSION_STATUSES, "EN_ATTENTE_PAIEMENT_CLIENT"),
  payoutMethod: f.optStr(),
  paymentMethod: f.optStr(),
  payoutPhone: f.optStr(),
  transactionRef: f.optStr(),
  createdAt: f.date(),
  paidAt: f.optDate(),
});

export const toAmbassadorPayout = mapper<AmbassadorPayoutDTO>({
  id: f.str(),
  ambassadorId: f.str(),
  ambassadorName: f.str(),
  amountFCFA: f.num(),
  payoutMethod: f.str(),
  payoutPhone: f.str(),
  status: f.oneOf(PAYOUT_STATUSES, "EN_ATTENTE"),
  transactionRef: f.optStr(),
  notes: f.optStr(),
  requestedAt: f.date(),
  processedAt: f.optDate(),
});

export const toAmbassadorCommissionSummary = mapper<AmbassadorCommissionSummaryDTO>({
  totalEarnedFCFA: f.num(),
  pendingFCFA: f.num(),
  paidFCFA: f.num(),
  requestedFCFA: f.num(),
  availableForWithdrawalFCFA: f.num(),
});

/* ---------------- Fiche, carte publique, classement, statistiques ---------------- */

export const toAmbassadorMe = mapper<AmbassadorMeDTO>({
  applicationId: f.str(),
  ambassadorCode: f.str(),
  fullName: f.str(),
  email: f.str(),
  phone: f.str(),
  city: f.str(),
  photoUrl: f.nullableStr(),
  tier: f.nullableStr(),
  commissionRatePercent: f.orNull(f.optNum()),
  status: f.constant("VALIDE" as const), // la route ne répond 200 qu'à un ambassadeur validé (sinon 404)
  validatedAt: f.orNull(f.optDate()),
});

export const toAmbassadorPublicCard = mapper<AmbassadorPublicCardDTO>({
  matricule: f.str(),
  fullName: f.str(),
  initials: f.str(),
  photoUrl: f.nullableStr(),
  city: f.str(),
  active: f.bool(false),
  status: f.oneOf(CARD_STATUSES, "INACTIF"),
  memberSince: f.orNull(f.optDate()),
});

export const toAmbassadorLeaderboardRow = mapper<AmbassadorLeaderboardRowDTO>({
  rank: f.num(),
  code: f.str(),
  name: f.str(),
  city: f.str(),
  prospectsCount: f.num(),
  projectsCount: f.num(),
  commissionsEarnedFCFA: f.num(),
  badge: f.str(),
});

export const toAmbassadorStats = mapper<AmbassadorStatsDTO>({
  totalAmbassadors: f.num(),
  suspendedAmbassadors: f.num(),
  pendingApplications: f.num(),
  totalProspects: f.num(),
  signedDeals: f.num(),
  totalPipelineFCFA: f.num(),
  totalCommissionsFCFA: f.num(),
  totalPaidOutFCFA: f.num(),
  pendingPayoutsCount: f.num(),
  pendingPayoutsAmountFCFA: f.num(),
});
