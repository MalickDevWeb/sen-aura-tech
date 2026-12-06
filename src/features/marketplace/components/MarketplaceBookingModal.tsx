import React, { useEffect, useRef } from "react";
import { CalendarCheck, MapPin } from "lucide-react";
import { Button, Dialog, Input, Notice, PriceDisplay, Rating, Textarea, UserAvatar } from "@/shared/ui";
import type { BookingForm, BookingState } from "../hooks/useBookingForm";
import { BookingGuestFields } from "./BookingGuestFields";
import { BookingGuestDone } from "./BookingGuestDone";

interface MarketplaceBookingModalProps {
  booking: BookingState;
  form: BookingForm;
}

const FORM_ID = "marketplace-booking-form";
const today = () => new Date().toISOString().slice(0, 10);

/** Erreur affichée en haut du formulaire et ramenée à l'écran : sinon, sous les champs, on ne la voit pas. */
const BookingError: React.FC<{ message: string }> = ({ message }) => {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [message]);
  return (
    <div ref={ref}>
      <Notice tone="error">{message}</Notice>
    </div>
  );
};

/** Réservation d'un pro, avec ou sans compte : contenu métier placé dans le Dialog partagé. */
export const MarketplaceBookingModal: React.FC<MarketplaceBookingModalProps> = ({ booking, form }) => {
  const { activePro, bookingDate, setBookingDate, bookingTime, setBookingTime } = booking;
  const { bookingAddress, setBookingAddress, bookingDescription, setBookingDescription } = booking;
  const { loggedIn, errors, clearError, submitting, bookingError: error, guestDone } = form;
  return (
    <Dialog
      open={!!activePro}
      onClose={form.closeBooking}
      title={guestDone ? "Demande envoyée" : activePro ? `Réserver ${activePro.fullName}` : "Réservation"}
      description={
        guestDone
          ? undefined
          : "Choisissez le créneau et l'adresse d'intervention. Le professionnel confirme sous 24 h."
      }
      footer={
        guestDone ? (
          <Button variant="ghost" onClick={form.closeBooking}>
            Fermer
          </Button>
        ) : (
          <>
            <Button variant="ghost" onClick={form.closeBooking} disabled={submitting}>
              Annuler
            </Button>
            <Button type="submit" form={FORM_ID} loading={submitting} icon={<CalendarCheck className="h-4 w-4" />}>
              Envoyer la demande
            </Button>
          </>
        )
      }
    >
      {guestDone && <BookingGuestDone done={guestDone} onCreateAccount={form.createAccount} />}
      {activePro && !guestDone && (
        <form id={FORM_ID} ref={form.formRef} onSubmit={form.handleConfirmBooking} noValidate className="space-y-4">
          <div className="flex items-center gap-3 rounded-2xl bg-ink-50 p-3">
            <UserAvatar name={activePro.fullName} src={activePro.avatar || null} size={52} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-bold text-navy-900">{activePro.fullName}</p>
              <p className="flex items-center gap-1 truncate text-[12.5px] text-ink-600">
                <span className="font-semibold text-gold-700">{activePro.category}</span>
                <span aria-hidden="true">·</span>
                <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {activePro.region}
              </p>
              <Rating value={activePro.rating} count={activePro.reviewsCount} className="mt-0.5 text-[12px]" />
            </div>
          </div>

          {(error || errors.proId) && <BookingError message={(error || errors.proId)!} />}

          {!loggedIn && <BookingGuestFields form={form} />}

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Date souhaitée"
              name="date"
              type="date"
              required
              min={today()}
              value={bookingDate}
              onChange={(e) => {
                setBookingDate(e.target.value);
                clearError("date");
              }}
              error={errors.date}
            />
            <Input
              label="Heure d'intervention"
              name="time"
              type="time"
              required
              min="07:00"
              max="20:00"
              value={bookingTime}
              onChange={(e) => {
                setBookingTime(e.target.value);
                clearError("time");
              }}
              error={errors.time}
            />
          </div>
          <Input
            label="Adresse d'intervention"
            name="address"
            required
            value={bookingAddress}
            onChange={(e) => {
              setBookingAddress(e.target.value);
              clearError("address");
            }}
            placeholder="Ex : Villa 14, Sacré-Cœur 3, Dakar"
            error={errors.address}
          />
          <Textarea
            label="Votre besoin (facultatif)"
            name="description"
            rows={3}
            value={bookingDescription}
            onChange={(e) => {
              setBookingDescription(e.target.value);
              clearError("description");
            }}
            placeholder="Ex : remplacement d'un disjoncteur, prises qui chauffent…"
            error={errors.description}
          />

          <div className="flex items-center justify-between rounded-2xl border border-ink-100 px-4 py-3">
            <span className="text-[13.5px] text-ink-600">Tarif indicatif (2 h)</span>
            <PriceDisplay
              amountFcfa={activePro.hourlyRateFCFA ? activePro.hourlyRateFCFA * 2 : null}
              className="text-[16px]"
            />
          </div>
        </form>
      )}
    </Dialog>
  );
};
