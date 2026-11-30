/**
 * Marketplace des pros : annuaire public et réservations. Le client est toujours l'utilisateur du jeton.
 * Voir contract/domains/shop.ts.
 */
import type { ProfessionalDTO } from "../contract/types";
import type { BookingRequestDTO, MarketplaceBookingDTO, MyBookingDTO } from "../contract/domains/shop.types";
import { request } from "../transport";

export const marketplaceApi = {
  listProviders() {
    return request<{ providers: ProfessionalDTO[] }>("GET", "/api/db/providers");
  },
  book(body: BookingRequestDTO) {
    return request<{ booking: MarketplaceBookingDTO; bookingId: string }>("POST", "/api/marketplace/book", { body });
  },
  /** Réservations où l'utilisateur est le client (`as: "CLIENT"`) ou le pro réservé (`as: "PRO"`). */
  myBookings() {
    return request<{ bookings: MyBookingDTO[] }>("GET", "/api/marketplace/bookings");
  },
};
