import type React from "react";
import { getSession, guestContact, on } from "@/shared/shell";
import { useEffect, useRef, useState } from "react";
import { useValidatedForm } from "@/shared/validation";
import { bookingSchema, guestBookingSchema } from "@/services/api/contract/domains/shop.schemas";
import type { BookingRequestDTO } from "@/services/api/contract/domains/shop.types";
import type { useMarketplace } from "./useMarketplace";
import { marketplaceService } from "../services/marketplace.service";
import { pendingClaims } from "../services/pendingClaims";

export type BookingState = ReturnType<typeof useMarketplace>["booking"];

/** Demande envoyée sans compte : écran de fin (créer son compte, ou continuer sur WhatsApp). */
export interface GuestBookingDone {
  bookingId: string;
  proName: string;
  proCategory: string;
  date: string;
  time: string;
  address: string;
  fullName: string;
  phone: string;
}

/**
 * Formulaire de réservation d'un pro : avec un compte (bookingSchema), ou sans compte avec nom et téléphone
 * (guestBookingSchema). Une réservation faite sans compte est rattachée au compte dès la connexion.
 */
export function useBookingForm(booking: BookingState, openAuth: () => void) {
  const [submitting, setSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [loggedIn, setLoggedIn] = useState(getSession().isLoggedIn);
  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [guestDone, setGuestDone] = useState<GuestBookingDone | null>(null);
  const account = useValidatedForm(bookingSchema);
  const guest = useValidatedForm(guestBookingSchema);
  const formRef = useRef<HTMLFormElement>(null);
  const { setBookingSuccess, setBookingProId } = booking;

  useEffect(() => {
    const sync = () => setLoggedIn(getSession().isLoggedIn);
    // Connexion : on rattache les réservations faites sans compte dans ce navigateur.
    const claim = async () => {
      if (!getSession().isLoggedIn || pendingClaims().length === 0) return;
      const n = await marketplaceService.claimPendingBookings();
      if (n === 0) return;
      guestContact.clear();
      setGuestDone(null);
      setBookingProId(null);
      setBookingSuccess({
        title: n > 1 ? "Vos réservations sont dans votre espace" : "Votre réservation est dans votre espace",
        text: "Suivez-la dans votre espace client, rubrique « Techniciens réservés ». Le professionnel confirme sous 24 h.",
      });
    };
    const u1 = on("ROLE_CHANGED", sync);
    const u2 = on("USER_LOGGED_OUT", sync);
    const u3 = on("USER_LOGGED_IN", () => {
      sync();
      void claim();
    });
    sync();
    void claim();
    return () => {
      u3();
      u1();
      u2();
    };
  }, [setBookingProId, setBookingSuccess]);

  const errors = loggedIn ? account.errors : guest.errors;
  const clearError = (field: string) => {
    account.clearError(field);
    guest.clearError(field);
  };

  const closeBooking = () => {
    setBookingProId(null);
    setGuestDone(null);
    setBookingError(null);
    account.setServerErrors(null);
    guest.setServerErrors(null);
  };

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    const pro = booking.activePro;
    if (!pro || submitting) return;
    const sansCompte = !getSession().isLoggedIn;
    const form = sansCompte ? guest : account;
    setBookingError(null);
    const values = {
      proId: pro.id,
      date: booking.bookingDate,
      time: booking.bookingTime,
      address: booking.bookingAddress,
      description: booking.bookingDescription.trim() || undefined,
      ...(sansCompte ? { guestName, guestPhone } : {}),
    };
    await form.submit(
      values,
      async (data) => {
        setSubmitting(true);
        const r = await marketplaceService.createBooking(data as BookingRequestDTO);
        setSubmitting(false);
        if (!r.ok) {
          form.setServerErrors(r.fieldErrors);
          setBookingError(r.error || "La réservation n'a pas pu être enregistrée.");
          return;
        }
        booking.setBookingDescription("");
        if (sansCompte) {
          // Coordonnées reprises si le visiteur crée son compte ; la fenêtre affiche l'écran de fin.
          guestContact.save({ fullName: guestName.trim(), phone: guestPhone.trim() });
          setGuestDone({
            bookingId: r.booking!.id,
            proName: pro.fullName,
            proCategory: pro.category,
            date: r.booking!.date,
            time: r.booking!.time,
            address: booking.bookingAddress.trim(),
            fullName: guestName.trim(),
            phone: guestPhone.trim(),
          });
          return;
        }
        setBookingSuccess({
          title: "Demande de réservation envoyée",
          text: `${pro.fullName} · ${r.booking!.date} à ${r.booking!.time} · référence ${r.booking!.id} — en attente de confirmation par le professionnel.`,
        });
        closeBooking();
      },
      formRef.current,
    );
  };

  return {
    submitting,
    bookingError,
    loggedIn,
    errors,
    clearError,
    formRef,
    closeBooking,
    handleConfirmBooking,
    guest: { name: guestName, setName: setGuestName, phone: guestPhone, setPhone: setGuestPhone },
    guestDone,
    /** Écran de fin : créer son compte (nom et numéro repris), la réservation y sera rattachée. */
    createAccount: () => openAuth(),
    login: () => openAuth(),
  };
}

export type BookingForm = ReturnType<typeof useBookingForm>;
