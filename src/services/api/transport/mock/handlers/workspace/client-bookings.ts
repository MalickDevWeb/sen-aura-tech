/**
 * Espace client : annulation de sa réservation de technicien (POST /api/v1/prestations/client/reservations/:id/annulation).
 * Règles et messages : api/contracts/v1/prestations.yaml (`nouveau.prestations.client.reservations.annuler`).
 */
import { checkClientBookingCancel, clientCanCancelBooking } from "@/domains/prestations";
import { bookingCancelSchema } from "../../../../contract/domains/cancel-reason";
import type { ClientBookingDTO } from "../../../../contract/domains/prestations-v1";
import type { BookingDTO } from "../../../../contract/types";
import { audit, commit } from "../../db";
import { fail, ok, type MockRoute } from "../../router";
import { parseBody, withSeed } from "./shared";

type StoredBooking = BookingDTO & Pick<ClientBookingDTO, "cancelledBy" | "cancelReason"> & { updatedAt?: string };

/** Réservation vue par son client : `canCancel` tant qu'elle n'a pas démarré. */
export const clientBookingView = (b: StoredBooking): ClientBookingDTO => {
  // `proUserId` (compte du pro, interne à la Marketplace) n'appartient pas à ReservationDto.
  const { proUserId: _p, updatedAt: _u, ...dto } = b as StoredBooking & { proUserId?: string | null };
  return { ...dto, canCancel: clientCanCancelBooking(b.status) };
};

export const clientBookingRoutes: MockRoute[] = [
  {
    method: "POST",
    path: "/api/v1/prestations/client/reservations/:id/annulation",
    auth: "user",
    handler: withSeed((ctx) => {
      // Réservation d'un autre client : même réponse qu'une réservation inconnue (pas de distinction).
      const booking = (ctx.db.bookings as StoredBooking[]).find(
        (b) => b.id === ctx.params.id && b.clientId === ctx.user!.id,
      );
      if (!booking) return fail(404, "Réservation introuvable.");
      const parsed = parseBody(bookingCancelSchema, ctx.body ?? {});
      if ("res" in parsed) return parsed.res;
      const refused = checkClientBookingCancel(booking.status);
      if (refused) return fail(409, refused);
      const reason = parsed.data.reason || undefined;
      Object.assign(booking, {
        status: "ANNULEE",
        cancelledBy: "CLIENT",
        cancelReason: reason,
        updatedAt: new Date().toISOString(),
      } satisfies Partial<StoredBooking>);
      audit(ctx.user!.id, "BOOKING_CANCELLED_BY_CLIENT", booking.id, reason);
      commit();
      return ok({ booking: clientBookingView(booking) });
    }),
  },
];
