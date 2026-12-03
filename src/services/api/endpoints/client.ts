/**
 * Espace client — fonctions typées (domaine d). Le serveur ne renvoie que les données de l'utilisateur du jeton.
 * Contrat : contract/domains/workspace.ts. Réponses passées par ../mappers/workspace.ts (et quotes.ts, shop.ts).
 * Écritures du client : quotesApi.decide (devis), ticketsApi.create (support).
 */
import { request } from "../transport";
import { f, mapped, shape } from "../mappers/core";
import { toQuoteRequest } from "../mappers/quotes";
import { toBooking } from "../mappers/shop";
import { toClientCourse, toClientOrder, toClientStats, toClientTicket } from "../mappers/workspace";

export const clientApi = {
  quotes: () => mapped(request("GET", "/api/client/quotes"), shape({ quotes: f.list(toQuoteRequest) })),
  orders: () => mapped(request("GET", "/api/client/orders"), shape({ orders: f.list(toClientOrder) })),
  bookings: () => mapped(request("GET", "/api/client/bookings"), shape({ bookings: f.list(toBooking) })),
  courses: () => mapped(request("GET", "/api/client/courses"), shape({ courses: f.list(toClientCourse) })),
  tickets: () => mapped(request("GET", "/api/client/tickets"), shape({ tickets: f.list(toClientTicket) })),
  stats: () => mapped(request("GET", "/api/client/stats"), shape({ stats: f.obj(toClientStats) })),
};
