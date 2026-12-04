/**
 * Mappeurs des espaces de travail : espace client, espace prestataire (fiche, missions, gains, réalisations)
 * et tickets de support.
 * Contrat : contract/types.ts (TicketDTO), contract/domains/workspace.ts et contract/domains/quotes.ts (SupportTicketDTO).
 */
import type { TicketDTO } from "../contract/types";
import { TICKET_PRIORITIES, TICKET_STATUSES, type SupportTicketDTO } from "../contract/domains/quotes";
import {
  PRO_PAYOUT_METHODS,
  type ClientCourseDTO,
  type ClientOrderDTO,
  type ClientStatsDTO,
  type ClientTicketDTO,
  type PortfolioItemDTO,
  type ProEarningsDTO,
  type ProMissionDTO,
  type ProMissionStatus,
  type ProPayoutDTO,
  type ProProfileDTO,
  type ProStatsDTO,
} from "../contract/domains/workspace";
import { f, mapper } from "./core";
import { toCourse } from "./academy";
import { ORDER_STATUSES, toOrder, toProfessional } from "./shop";
import { orderCancellationSpec } from "./commerce";
import { POLES } from "./quotes";

/* ---------------- Valeurs fermées (un statut inconnu devient l'état neutre) ---------------- */

/** Ticket illisible → OUVERT : jamais un faux « résolu ». */
const TICKET_STATUS_VALUES: readonly TicketDTO["status"][] = TICKET_STATUSES;
/** Priorité illisible → Moyenne (priorité par défaut à la création). */
const TICKET_PRIORITY_VALUES: readonly TicketDTO["priority"][] = TICKET_PRIORITIES;
/** Mission illisible → DISPONIBLE (état initial) : jamais une mission « terminée » qui n'a pas été déclarée. */
export const PRO_MISSION_STATUSES: readonly ProMissionStatus[] = [
  "DISPONIBLE",
  "ACCEPTEE",
  "EN_ROUTE",
  "SUR_SITE",
  "TRAVAUX_EN_COURS",
  "TERMINEE",
  "ANNULEE",
];
/** Retrait illisible → EN_ATTENTE : jamais un faux « payé ». */
export const PRO_PAYOUT_STATUSES: readonly ProPayoutDTO["status"][] = ["EN_ATTENTE", "PAYE", "REJETE"];
const PRO_PAYOUT_METHOD_VALUES: readonly ProPayoutDTO["paymentMethod"][] = [...PRO_PAYOUT_METHODS, "VIREMENT"];
/** Profil illisible → PENDING : jamais un faux profil validé. */
const PRO_PROFILE_STATUSES: readonly ProProfileDTO["profileStatus"][] = ["ACTIVE", "PENDING"];
const MEDIA_TYPES: readonly PortfolioItemDTO["mainMediaType"][] = ["image", "video"];

/* ---------------- Tickets de support ---------------- */

const toTicketMessage = mapper<TicketDTO["messages"][number]>({
  sender: f.str(),
  text: f.str(),
  timestamp: f.date(),
});

export const toTicket = mapper<TicketDTO>({
  id: f.str(),
  userId: f.str(),
  userName: f.str(),
  subject: f.str(),
  pole: f.oneOf(POLES, "SOLUTIONS_NUMERIQUES"),
  priority: f.oneOf(TICKET_PRIORITY_VALUES, "Moyenne"),
  status: f.oneOf(TICKET_STATUS_VALUES, "OUVERT"),
  messages: f.list(toTicketMessage),
  createdAt: f.date(),
});

/** Ticket des routes /api/tickets (utilisateur : les siens ; admin : tous). */
export const toSupportTicket = mapper<SupportTicketDTO>({
  ...toTicket.spec,
  category: f.optStr(),
  userPhone: f.optStr(),
  updatedAt: f.optDate(),
  anonymizedAt: f.optDate(),
});

/** Ticket de l'espace client (GET /api/client/tickets). */
export const toClientTicket = mapper<ClientTicketDTO>({
  ...toTicket.spec,
  category: f.optStr(),
  description: f.optStr(),
  userPhone: f.optStr(),
  anonymizedAt: f.optDate(),
});

/* ---------------- Espace client ---------------- */

export const toClientOrder = mapper<ClientOrderDTO>({
  ...toOrder.spec,
  status: f.optOneOf(ORDER_STATUSES),
  ...orderCancellationSpec,
});

export const toClientCourse = mapper<ClientCourseDTO>({
  ...toCourse.spec,
  enrollmentId: f.str(),
  progressPercent: f.num(),
  certificateId: f.optStr(),
  enrolledAt: f.date(),
  description: f.optStr(),
});

export const toClientStats = mapper<ClientStatsDTO>({
  quotes: f.num(),
  quotesAwaitingDecision: f.num(),
  orders: f.num(),
  ordersInProgress: f.num(),
  totalPaidFCFA: f.num(),
  bookings: f.num(),
  upcomingBookings: f.num(),
  courses: f.num(),
  certificates: f.num(),
  openTickets: f.num(),
});

/* ---------------- Espace prestataire ---------------- */

export const toProProfile = mapper<ProProfileDTO>({
  ...toProfessional.spec,
  userId: f.str(),
  coverageAreas: f.strList(),
  /** Ancien nom : `available` (même interrupteur). Absent → disponible, comme le faisait l'écran de la fiche. */
  isOnline: f.bool(true).from("available"),
  profileStatus: f.oneOf(PRO_PROFILE_STATUSES, "PENDING"),
  exists: f.bool(),
});

export const toProMission = mapper<ProMissionDTO>({
  id: f.str(),
  title: f.str(),
  description: f.str(),
  clientName: f.str(),
  clientPhone: f.str(),
  location: f.str(),
  region: f.str(),
  pole: f.str(),
  rewardFCFA: f.num(),
  scheduledDate: f.date(),
  status: f.oneOf(PRO_MISSION_STATUSES, "DISPONIBLE"),
  isDirect: f.bool(),
  assignedPro: f.optStr(),
  acceptedAt: f.optDate(),
  completedAt: f.optDate(),
  technicianReport: f.optStr(),
  completionPhoto: f.optStr(),
  createdAt: f.date(),
});

export const toProStats = mapper<ProStatsDTO>({
  isOnline: f.bool(),
  availableMissions: f.num(),
  activeMissions: f.num(),
  completedMissions: f.num(),
  totalEarnedFCFA: f.num(),
  availableBalanceFCFA: f.num(),
  rating: f.num(),
  reviewsCount: f.num(),
  verified: f.bool(),
  portfolioCount: f.num(),
});

export const toProPayout = mapper<ProPayoutDTO>({
  id: f.str(),
  /** Référence affichée = identifiant du retrait quand le serveur ne la renvoie pas à part. */
  transactionRef: f.str().from("id"),
  amountFCFA: f.num(),
  paymentMethod: f.knownOrRaw(PRO_PAYOUT_METHOD_VALUES, "WAVE"),
  phone: f.str(),
  status: f.oneOf(PRO_PAYOUT_STATUSES, "EN_ATTENTE"),
  /** Anciens noms lus par l'écran des retraits : createdAt, timestamp. */
  requestedAt: f.date().from("createdAt", "created_at", "timestamp"),
  processedAt: f.optDate(),
});

export const toProEarnings = mapper<ProEarningsDTO>({
  totalEarnedFCFA: f.num(),
  paidOutFCFA: f.num(),
  pendingPayoutFCFA: f.num(),
  availableBalanceFCFA: f.num(),
});

export const toPortfolioItem = mapper<PortfolioItemDTO>({
  id: f.str(),
  proUserId: f.str(),
  proName: f.str(),
  title: f.str(),
  description: f.str(),
  specialty: f.str(),
  category: f.str(),
  location: f.str(),
  estimatedCostFCFA: f.optNum(),
  executionTime: f.optStr(),
  guaranteePeriod: f.optStr(),
  mainMediaUrl: f.str(),
  mainMediaType: f.oneOf(MEDIA_TYPES, "image"),
  galleryImages: f.strList(),
  /** Absent → visible (comportement de l'écran : seul `isActive === false` masque une réalisation). */
  isActive: f.bool(true),
  completedAt: f.optDate(),
  createdAt: f.date(),
  updatedAt: f.optDate(),
});
