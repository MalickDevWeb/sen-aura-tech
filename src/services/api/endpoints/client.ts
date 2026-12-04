/**
 * Espace client — fonctions typées (domaine d). Le serveur ne renvoie que les données de l'utilisateur du jeton.
 * Contrat : contract/domains/workspace.ts. Réponses passées par ../mappers/workspace.ts (et quotes.ts, shop.ts).
 * Écritures du client : quotesApi.decide (devis), ticketsApi.create (support).
 */
import { request } from "../transport";
import { f, mapped, shape } from "../mappers/core";
import { toQuoteRequest } from "../mappers/quotes";
import { toClientBooking } from "../mappers/prestations";
import type { BookingCancelInput } from "../contract/domains/cancel-reason";
import { toClientCourse, toClientOrder, toClientStats, toClientTicket } from "../mappers/workspace";

export const clientApi = {
  quotes: () => mapped(request("GET", "/api/client/quotes"), shape({ quotes: f.list(toQuoteRequest) })),
  orders: () => mapped(request("GET", "/api/client/orders"), shape({ orders: f.list(toClientOrder) })),
  bookings: () => mapped(request("GET", "/api/client/bookings"), shape({ bookings: f.list(toClientBooking) })),
  /** POST /api/v1/prestations/client/reservations/:id/annulation — sa réservation EN_ATTENTE ou CONFIRMEE. */
  cancelBooking: (bookingId: string, input: BookingCancelInput) =>
    mapped(
      request("POST", `/api/v1/prestations/client/reservations/${encodeURIComponent(bookingId)}/annulation`, {
        body: input,
      }),
      shape({ booking: f.obj(toClientBooking) }),
    ),
  courses: () => mapped(request("GET", "/api/client/courses"), shape({ courses: f.list(toClientCourse) })),
  tickets: () => mapped(request("GET", "/api/client/tickets"), shape({ tickets: f.list(toClientTicket) })),
  stats: () => mapped(request("GET", "/api/client/stats"), shape({ stats: f.obj(toClientStats) })),
};
