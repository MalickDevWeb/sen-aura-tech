import { marketplaceApi } from "@/services/api/endpoints/marketplace";
import type { ProfessionalDTO } from "@/services/api/contract/types";
import type { BookingRequestDTO, MarketplaceBookingDTO } from "@/services/api/contract/domains/shop.types";
import type { FieldErrors } from "@/shared/validation";
import { store } from "@/shared/state/store";
import { eventBus, EVENTS } from "@/shared/state/event-bus";

/**
 * L'API renvoie parfois `name` / `location` au lieu de `fullName` / `region`
 * et omet certains champs : on normalise ici pour que l'affichage et les filtres restent fiables.
 */
function normalizeProvider(raw: any): ProfessionalDTO {
  return {
    ...raw,
    id: String(raw?.id ?? ""),
    fullName: raw?.fullName || raw?.name || "Professionnel",
    region: raw?.region || raw?.location || "Sénégal",
    category: raw?.category || "Autres",
    avatar: raw?.avatar || "",
    rating: Number(raw?.rating) || 0,
    reviewsCount: Number(raw?.reviewsCount ?? raw?.reviews ?? 0) || 0,
    hourlyRateFCFA: Number(raw?.hourlyRateFCFA) || 0,
    verified: Boolean(raw?.verified),
    skills: Array.isArray(raw?.skills) ? raw.skills.filter(Boolean) : [],
    bio: raw?.bio || "",
    completedJobs: Number(raw?.completedJobs) || 0,
    available: raw?.available !== false,
    phone: raw?.phone || "",
  };
}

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
    return (res.data?.providers || []).filter(Boolean).map(normalizeProvider);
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
    store.bookings.unshift(booking as any);
    eventBus.publish(EVENTS.PRO_BOOKED, booking);
    return { ok: true, booking };
  },
};
