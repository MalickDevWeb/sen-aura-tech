import React from "react";
import { Input } from "@/shared/ui";
import type { BookingForm } from "../hooks/useBookingForm";

/** Réservation sans compte : le nom et le numéro suffisent ; le compte se crée ensuite, si le visiteur le veut. */
export const BookingGuestFields: React.FC<{ form: BookingForm }> = ({ form }) => {
  const { guest, errors, clearError } = form;
  return (
    <div className="space-y-3 rounded-2xl border border-ink-100 p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-[14px] font-bold text-navy-900">Vos coordonnées</p>
        <p className="text-[12.5px] text-ink-600">
          Déjà un compte ?{" "}
          <button type="button" onClick={form.login} className="font-semibold text-gold-700 underline">
            Se connecter
          </button>
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Votre nom"
          name="guestName"
          required
          autoComplete="name"
          value={guest.name}
          onChange={(e) => {
            guest.setName(e.target.value);
            clearError("guestName");
          }}
          placeholder="Ex : Awa Diop"
          error={errors.guestName}
        />
        <Input
          label="Téléphone / WhatsApp"
          name="guestPhone"
          type="tel"
          inputMode="tel"
          required
          autoComplete="tel"
          value={guest.phone}
          onChange={(e) => {
            guest.setPhone(e.target.value);
            clearError("guestPhone");
          }}
          placeholder="+221 77 000 00 00"
          error={errors.guestPhone}
        />
      </div>
      <p className="text-[12px] text-ink-600">
        Pas besoin de compte : le professionnel vous rappelle sur ce numéro pour confirmer.
      </p>
    </div>
  );
};
