import { marketplaceApi } from "@/services/api/endpoints/marketplace";
import { emit, sessionData } from "@/shared/shell";
import type { ProfessionalDTO } from "@/services/api/contract/types";
import type { BookingRequestDTO, MarketplaceBookingDTO } from "@/services/api/contract/domains/shop.types";
import type { FieldErrors } from "@/shared/validation";
import { forgetClaim, pendingClaims, rememberClaim } from "./pendingClaims";

/**
 * L'API renvoie parfois `name` / `location` au lieu de `fullName` / `region`
 * et omet certains champs : on normalise ici pour que l'affichage et les filtres restent fiables.
 */
export interface BookingResult {
  ok: boolean;
  booking?: MarketplaceBookingDTO;
  /** Réservation sans compte : à rattacher au compte après connexion (gardé par rememberClaim). */
  claimToken?: string;
  error?: string;
  fieldErrors?: FieldErrors;
}

export const marketplaceService = {
  /** Annuaire des pros. Serveur injoignable ou trop lent : erreur levée (l'écran affiche « Connexion lente »). */
  async fetchProviders(): Promise<ProfessionalDTO[]> {
    const res = await marketplaceApi.listProviders();
    if (!res.ok) throw new Error(res.error || "Annuaire indisponible.");
    return res.data?.providers || []; // déjà au format du contrat (mappers/shop.ts)
  },

  /** Réservation enregistrée par le serveur ; l'état local n'est mis à jour qu'après sa confirmation. */
  async createBooking(body: BookingRequestDTO): Promise<BookingResult> {
    const res = await marketplaceApi.book(body);
    if (!res.ok || !res.data?.booking) {
      return {
        ok: false,
        error: res.error || "La réservation n'a pas pu être enregistrée.",
        fieldErrors: (res.data as any)?.fieldErrors,
      };
    }
    const booking = res.data.booking;
    const claimToken = res.data.claimToken;
    if (claimToken) rememberClaim(res.data.bookingId || booking.id, claimToken);
    else sessionData.bookings.unshift(booking as any);
    emit("PRO_BOOKED", booking);
    return { ok: true, booking, claimToken };
  },

  /**
   * Rattache au compte connecté les réservations faites sans compte dans ce navigateur. Rend le nombre
   * rattachées. Un refus définitif (404 : jeton expiré ou déjà utilisé) oublie la réservation ; une panne la garde.
   */
  async claimPendingBookings(): Promise<number> {
    let rattachees = 0;
    for (const claim of pendingClaims()) {
      const res = await marketplaceApi.claimBooking(claim.bookingId, claim.token);
      if (res.ok) rattachees += 1;
      if (res.ok || res.status === 404 || res.status === 403) forgetClaim(claim.bookingId);
    }
    return rattachees;
  },
};
