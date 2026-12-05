import React, { useEffect, useRef } from "react";
import { CalendarCheck, LogIn, MapPin } from "lucide-react";
import type { ProfessionalDTO } from "@/services/api/contract/types";
import type { FieldErrors } from "@/shared/validation";
import { Button, Dialog, Input, Notice, PriceDisplay, Rating, Textarea, UserAvatar } from "@/shared/ui";

interface MarketplaceBookingModalProps {
  activePro: ProfessionalDTO | undefined;
  loggedIn: boolean;
  bookingDate: string;
  setBookingDate: (val: string) => void;
  bookingTime: string;
  setBookingTime: (val: string) => void;
  bookingAddress: string;
  setBookingAddress: (val: string) => void;
  bookingDescription: string;
  setBookingDescription: (val: string) => void;
  errors: FieldErrors;
  clearError: (field: string) => void;
  submitting: boolean;
  error: string | null;
  formRef: React.Ref<HTMLFormElement>;
  onConfirm: (e: React.FormEvent) => void;
  onCancel: () => void;
  onLogin: () => void;
}

const FORM_ID = "marketplace-booking-form";
const today = () => new Date().toISOString().slice(0, 10);

/** Erreur affichée en haut du formulaire et ramenée à l'écran : sinon, sous les champs, on ne la voit pas. */
const BookingError: React.FC<{ message: string }> = ({ message }) => {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => ref.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }), [message]);
  return (
    <div ref={ref}>
      <Notice tone="error">{message}</Notice>
    </div>
  );
};

/** Réservation d'un pro : contenu métier placé dans le Dialog partagé. */
export const MarketplaceBookingModal: React.FC<MarketplaceBookingModalProps> = ({
  activePro,
  loggedIn,
  bookingDate,
  setBookingDate,
  bookingTime,
  setBookingTime,
  bookingAddress,
  setBookingAddress,
  bookingDescription,
  setBookingDescription,
  errors,
  clearError,
  submitting,
  error,
  formRef,
  onConfirm,
  onCancel,
  onLogin,
}) => (
  <Dialog
    open={!!activePro}
    onClose={onCancel}
    title={activePro ? `Réserver ${activePro.fullName}` : "Réservation"}
    description="Choisissez le créneau et l'adresse d'intervention. Le professionnel confirme sous 24 h."
    footer={
      <>
        <Button variant="ghost" onClick={onCancel} disabled={submitting}>
          Annuler
        </Button>
        {loggedIn ? (
          <Button type="submit" form={FORM_ID} loading={submitting} icon={<CalendarCheck className="h-4 w-4" />}>
            Envoyer la demande
          </Button>
        ) : (
          <Button onClick={onLogin} icon={<LogIn className="h-4 w-4" />}>
            Se connecter pour réserver
          </Button>
        )}
      </>
    }
  >
    {activePro && (
      <form id={FORM_ID} ref={formRef} onSubmit={onConfirm} noValidate className="space-y-4">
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

        {!loggedIn && (
          <Notice tone="info">
            Connectez-vous (ou créez votre compte client) pour envoyer la demande : vous la suivrez ensuite dans votre
            espace.
          </Notice>
        )}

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
