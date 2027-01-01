/**
 * Mappeurs des devis : demande de devis, lignes chiffrées de la proposition, devis complet (parrainage, décision).
 * Contrat : contract/types.ts (QuoteRequestDTO, QuoteItemDTO) et contract/domains/quotes.ts (QuoteDTO).
 */
import type { PoleType, QuoteItemDTO, QuoteRequestDTO } from "../contract/types";
import { POLE_VALUES, type QuoteDTO } from "../contract/domains/quotes";
import { f, mapper } from "./core";

/* ---------------- Valeurs fermées (un statut inconnu devient l'état neutre) ---------------- */

/** Jamais de faux « validé » : un statut illisible reste EN_ATTENTE. */
export const QUOTE_STATUSES: readonly QuoteRequestDTO["status"][] = [
  "EN_ATTENTE",
  "EN_ETUDE",
  "PROPOSITION_ENVOYEE",
  "VALIDE",
  "REFUSE",
  "ANNULE",
];
/** Règlement illisible → absent (jamais un faux « payé »). */
export const QUOTE_PAYMENT_STATUSES: readonly NonNullable<QuoteRequestDTO["paymentStatus"]>[] = [
  "EN_ATTENTE",
  "PAYE",
  "PARTIELLEMENT_REMBOURSE",
  "REMBOURSE",
];
/** Décision du client : une valeur illisible n'est jamais lue comme une acceptation. */
export const QUOTE_DECISIONS: readonly NonNullable<QuoteRequestDTO["clientDecision"]>[] = [
  "ACCEPTED",
  "REJECTED",
  "PENDING",
];
/** Pôle : liste fermée du contrat. Valeur inconnue → SOLUTIONS_NUMERIQUES (pôle par défaut du formulaire et des tickets). */
export const POLES: readonly PoleType[] = POLE_VALUES;

/* ---------------- Devis ---------------- */

/** Ligne chiffrée de la proposition commerciale. */
export const toQuoteItem = mapper<QuoteItemDTO>({
  description: f.str(),
  quantity: f.num(1),
  unitPriceFCFA: f.num(),
  totalFCFA: f.num(),
});

export const toQuoteRequest = mapper<QuoteRequestDTO>({
  id: f.str(),
  userId: f.str(),
  prospectId: f.optStr(),
  userName: f.str(),
  userPhone: f.str(),
  userEmail: f.optStr(),
  userRegion: f.optStr(),
  pole: f.oneOf(POLES, "SOLUTIONS_NUMERIQUES"),
  serviceTitle: f.str(),
  projectType: f.optStr(),
  description: f.str(),
  region: f.str(),
  budgetFCFA: f.optNum(),
  options: f.optStrList(),
  timeframe: f.optStr(),
  items: f.optList(toQuoteItem),
  proposalAmountFCFA: f.optNum(),
  adminNotes: f.optStr(),
  assignedExpertName: f.optStr(),
  assignedExpertPhone: f.optStr(),
  validUntil: f.optDate(),
  publishedAt: f.optDate(),
  clientDecision: f.optOneOf(QUOTE_DECISIONS),
  clientNotes: f.optStr(),
  status: f.oneOf(QUOTE_STATUSES, "EN_ATTENTE"),
  paymentStatus: f.optOneOf(QUOTE_PAYMENT_STATUSES),
  paidAt: f.optDate(),
  cancelledAt: f.optDate(),
  cancelReason: f.optStr(),
  partnerCode: f.optStr(),
  partnerName: f.optStr(),
  referrerCode: f.optStr(),
  referrerName: f.optStr(),
  createdAt: f.date(),
});

/** Devis complet (routes /api/quotes) : demande + nature du projet, parrain, dates de décision. */
export const toQuote = mapper<QuoteDTO>({
  ...toQuoteRequest.spec,
  projectType: f.optStr(),
  referrerCode: f.optStr(),
  referrerName: f.optStr(),
  decidedAt: f.optDate(),
  updatedAt: f.optDate(),
});
