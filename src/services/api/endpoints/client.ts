/**
 * Espace client — fonctions typées (domaine d). Le serveur ne renvoie que les données de l'utilisateur du jeton.
 * Contrat : contract/domains/workspace.ts. Écritures du client : quotesApi.decide (devis), ticketsApi.create (support).
 */
import type { BookingDTO, QuoteRequestDTO } from "../contract/types";
import type {
  ClientCourseDTO,
  ClientOrderDTO,
  ClientStatsDTO,
  ClientTicketDTO,
} from "../contract/domains/workspace";
import { request } from "../transport";

export const clientApi = {
  quotes: () => request<{ quotes: QuoteRequestDTO[] }>("GET", "/api/client/quotes"),
  orders: () => request<{ orders: ClientOrderDTO[] }>("GET", "/api/client/orders"),
  bookings: () => request<{ bookings: BookingDTO[] }>("GET", "/api/client/bookings"),
  courses: () => request<{ courses: ClientCourseDTO[] }>("GET", "/api/client/courses"),
  tickets: () => request<{ tickets: ClientTicketDTO[] }>("GET", "/api/client/tickets"),
  stats: () => request<{ stats: ClientStatsDTO }>("GET", "/api/client/stats"),
};
