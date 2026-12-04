/**
 * Mappeurs des partenaires : fiche, carte publique (QR code du badge), projets apportés, statistiques et retraits.
 * Contrat : contract/domains/quotes.ts (section partenaires).
 */
import {
  PARTNER_STATUSES,
  PAYOUT_METHODS,
  type PartnerDTO,
  type PartnerPayoutDTO,
  type PartnerProjectDTO,
  type PartnerPublicCardDTO,
  type PartnerStatsDTO,
} from "../contract/domains/quotes";
import { f, mapper } from "./core";

/* ---------------- Valeurs fermées (un statut inconnu devient l'état neutre) ---------------- */

/** Projet illisible → EN_COURS : sa commission reste prévisionnelle (jamais un faux « payé »). */
export const PARTNER_PROJECT_STATUSES: readonly PartnerProjectDTO["status"][] = ["EN_COURS", "LIVRE", "PAYE", "ANNULE"];
/** Retrait illisible → EN_ATTENTE (jamais un faux « versé »). */
export const PARTNER_PAYOUT_STATUSES: readonly PartnerPayoutDTO["status"][] = ["EN_ATTENTE", "PAYE", "REJETE"];

/* ---------------- Fiche et carte publique ---------------- */

export const toPartner = mapper<PartnerDTO>({
  id: f.str(),
  userId: f.optStr(),
  companyName: f.str(),
  contactName: f.str(),
  phone: f.str(),
  email: f.str(),
  sector: f.str(),
  city: f.str(),
  partnershipType: f.str(),
  /** Fiche illisible → EN_ATTENTE (jamais un faux « validé »). */
  status: f.oneOf(PARTNER_STATUSES, "EN_ATTENTE"),
  motivation: f.optStr(),
  validatedAt: f.optDate(),
  anonymizedAt: f.optDate(),
  createdAt: f.date(),
});

export const toPartnerPublicCard = mapper<PartnerPublicCardDTO>({
  partnerId: f.str(),
  companyName: f.str(),
  contactName: f.str(),
  sector: f.str(),
  city: f.str(),
  partnershipType: f.str(),
  active: f.bool(false),
  memberSince: f.orNull(f.optDate()),
});

/* ---------------- Projets, statistiques, retraits ---------------- */

export const toPartnerProject = mapper<PartnerProjectDTO>({
  id: f.str(),
  partnerId: f.str(),
  title: f.str(),
  clientName: f.str(),
  amountFCFA: f.num(),
  commissionFCFA: f.num(),
  status: f.oneOf(PARTNER_PROJECT_STATUSES, "EN_COURS"),
  createdAt: f.date(),
});

export const toPartnerPayout = mapper<PartnerPayoutDTO>({
  id: f.str(),
  partnerId: f.str(),
  amountFCFA: f.num(),
  method: f.knownOrRaw(PAYOUT_METHODS, "WAVE"),
  phone: f.str(),
  status: f.oneOf(PARTNER_PAYOUT_STATUSES, "EN_ATTENTE"),
  requestedAt: f.date(),
  processedAt: f.optDate(),
});

export const toPartnerStats = mapper<PartnerStatsDTO>({
  projectsCount: f.num(),
  inProgressCount: f.num(),
  deliveredCount: f.num(),
  paidCount: f.num(),
  totalBusinessFCFA: f.num(),
  earnedCommissionFCFA: f.num(),
  pendingCommissionFCFA: f.num(),
  forecastCommissionFCFA: f.num(),
  paidOutFCFA: f.num(),
  requestedFCFA: f.num(),
  availableFCFA: f.num(),
});
