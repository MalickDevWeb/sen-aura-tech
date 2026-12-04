/**
 * Mappeurs des prestations (contrat v1) : mission vue par l'admin (prix client, règlement, annulation) et
 * réservation vue par le client (annulation possible, motif). Contrat : contract/domains/prestations-v1.ts.
 */
import {
  BOOKING_CANCELLED_BY,
  MISSION_PAYMENT_STATUSES,
  type ClientBookingDTO,
  type MissionDTO,
} from "../contract/domains/prestations-v1";
import { f, mapper } from "./core";
import { toBooking } from "./shop";
import { toProMission } from "./workspace";

/** Mission : champs du prestataire + champs réservés à l'admin (absents pour le prestataire). */
export const toMission = mapper<MissionDTO>({
  ...toProMission.spec,
  clientPriceFCFA: f.optNum(),
  /** Règlement illisible → absent (jamais un faux « payé »). */
  paymentStatus: f.optOneOf(MISSION_PAYMENT_STATUSES),
  cancelledAt: f.optDate(),
  cancelReason: f.optStr(),
  interrupted: f.optBool(),
});

/** Réservation du client : `canCancel` absent ou illisible → pas de bouton d'annulation. */
export const toClientBooking = mapper<ClientBookingDTO>({
  ...toBooking.spec,
  cancelledBy: f.optOneOf(BOOKING_CANCELLED_BY),
  cancelReason: f.optStr(),
  canCancel: f.bool(false),
});
