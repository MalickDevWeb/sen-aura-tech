/**
 * Marketplace des pros : annuaire public et réservations. Le client est toujours l'utilisateur du jeton.
 * Voir contract/domains/shop.ts. Réponses passées par ../mappers/shop.ts.
 */
import type { BookingRequestDTO } from "../contract/domains/shop.types";
import { request } from "../transport";
import { f, mapped, shape } from "../mappers/core";
import { toMarketplaceBooking, toMyBooking, toProfessional } from "../mappers/shop";

export const marketplaceApi = {
  listProviders() {
    return mapped(request("GET", "/api/db/providers"), shape({ providers: f.list(toProfessional) }));
  },
  book(body: BookingRequestDTO) {
    return mapped(
      request("POST", "/api/marketplace/book", { body }),
      shape({ booking: f.obj(toMarketplaceBooking), bookingId: f.str() }),
    );
  },
  /** Réservations où l'utilisateur est le client (`as: "CLIENT"`) ou le pro réservé (`as: "PRO"`). */
  myBookings() {
    return mapped(request("GET", "/api/marketplace/bookings"), shape({ bookings: f.list(toMyBooking) }));
  },
};
