import { marketplaceApi } from "@/services/api/endpoints/marketplace";
import { emit, sessionData } from "@/shared/shell";
import type { ProfessionalDTO } from "@/services/api/contract/types";
import type { BookingRequestDTO, MarketplaceBookingDTO } from "@/services/api/contract/domains/shop.types";
import type { FieldErrors } from "@/shared/validation";

/**
 * L'API renvoie parfois `name` / `location` au lieu de `fullName` / `region`
 * et omet certains champs : on normalise ici pour que l'affichage et les filtres restent fiables.
 */
export interface BookingResult {
  ok: boolean;
  booking?: MarketplaceBookingDTO;
  error?: string;
  fieldErrors?: FieldErrors;
}

export const marketplaceService = {
  async fetchProviders(): Promise<ProfessionalDTO[]> {
    const res = await marketplaceApi.listProviders();
    if (!res.ok) {
      console.warn("Marketplace : annuaire indisponible :", res.error);
      return [];
    }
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
    sessionData.bookings.unshift(booking as any);
    emit("PRO_BOOKED", booking);
    return { ok: true, booking };
  },
};
