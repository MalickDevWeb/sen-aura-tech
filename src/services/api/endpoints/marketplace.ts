/**
 * Marketplace des pros : annuaire public et réservations (avec compte, ou sans compte : nom et téléphone).
 * Une réservation faite sans compte se rattache ensuite au compte (claimBooking).
 * Voir contract/domains/shop.ts. Réponses passées par ../mappers/shop.ts.
 */
import type { BookingRequestDTO } from "../contract/domains/shop.types";
import { request } from "../transport";
import { f, mapped, shape } from "../mappers/core";
import { toMarketplaceBooking, toMyBooking, toProfessional } from "../mappers/shop";

export const marketplaceApi = {
  listProviders() {
    return mapped(
      request("GET", "/api/db/providers", { slowRetry: true }),
      shape({ providers: f.list(toProfessional) }),
    );
  },
  book(body: BookingRequestDTO) {
    return mapped(
      request("POST", "/api/marketplace/book", { body }),
      shape({ booking: f.obj(toMarketplaceBooking), bookingId: f.str(), claimToken: f.optStr() }),
    );
  },
  /** POST /api/v1/prestations/reservations/:id/rattachement — réservation faite sans compte → espace du client. */
  claimBooking(bookingId: string, token: string) {
    return mapped(
      request("POST", `/api/v1/prestations/reservations/${encodeURIComponent(bookingId)}/rattachement`, {
        body: { token },
      }),
      shape({ booking: f.obj(toMarketplaceBooking) }),
    );
  },
  /** Réservations où l'utilisateur est le client (`as: "CLIENT"`) ou le pro réservé (`as: "PRO"`). */
  myBookings() {
    return mapped(request("GET", "/api/marketplace/bookings"), shape({ bookings: f.list(toMyBooking) }));
  },
};
