import type React from "react";
import { useEffect, useRef, useState } from "react";
import { store } from "@/shared/state/store";
import { eventBus, EVENTS } from "@/shared/state/event-bus";
import { useValidatedForm } from "@/shared/validation";
import { bookingSchema } from "@/services/api/contract/domains/shop.schemas";
import type { BookingRequestDTO } from "@/services/api/contract/domains/shop.types";
import type { useMarketplace } from "../../hooks/useMarketplace";
import { marketplaceService } from "../../services/marketplace.service";

type BookingState = ReturnType<typeof useMarketplace>["booking"];

/** Formulaire de réservation d'un pro : session, validation (bookingSchema) et envoi. */
export function useBookingForm(booking: BookingState, openAuth: () => void) {
  const [submitting, setSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [loggedIn, setLoggedIn] = useState(store.isLoggedIn);
  const { errors, submit, clearError, setServerErrors } = useValidatedForm(bookingSchema);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const sync = () => setLoggedIn(store.isLoggedIn);
    // Connexion / restauration de session (USER_LOGGED_IN), changement de profil (ROLE_CHANGED), déconnexion.
    const u1 = eventBus.subscribe(EVENTS.ROLE_CHANGED, sync);
    const u2 = eventBus.subscribe(EVENTS.USER_LOGGED_OUT, sync);
    const u3 = eventBus.subscribe(EVENTS.USER_LOGGED_IN, sync);
    sync();
    return () => {
      u3();
      u1();
      u2();
    };
  }, []);

  const closeBooking = () => {
    booking.setBookingProId(null);
    setBookingError(null);
    setServerErrors(null);
  };

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    const pro = booking.activePro;
    if (!pro || submitting) return;
    if (!store.isLoggedIn) {
      openAuth();
      return;
    }
    setBookingError(null);
    await submit(
      {
        proId: pro.id,
        date: booking.bookingDate,
        time: booking.bookingTime,
        address: booking.bookingAddress,
        description: booking.bookingDescription.trim() || undefined,
      },
      async (data) => {
        setSubmitting(true);
        const r = await marketplaceService.createBooking(data as BookingRequestDTO);
        setSubmitting(false);
        if (!r.ok) {
          setServerErrors(r.fieldErrors);
          setBookingError(r.error || "La réservation n'a pas pu être enregistrée.");
          return;
        }
        booking.setBookingSuccess({
          title: "Demande de réservation envoyée",
          text: `${pro.fullName} · ${r.booking!.date} à ${r.booking!.time} · référence ${r.booking!.id} — en attente de confirmation par le professionnel.`,
        });
        booking.setBookingDescription("");
        closeBooking();
      },
      formRef.current,
    );
  };

  return { submitting, bookingError, loggedIn, errors, clearError, formRef, closeBooking, handleConfirmBooking };
}
