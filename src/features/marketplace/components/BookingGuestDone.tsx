import React from "react";
import { CheckCircle2, MessageCircle, UserPlus } from "lucide-react";
import { Button } from "@/shared/ui";
import { openExternal, supportWhatsAppLink } from "@/services/notifications";
import type { GuestBookingDone } from "../hooks/useBookingForm";

/** Message prérempli envoyé sur le WhatsApp de SEN AURA TECH : tout le détail de la demande. */
export function guestBookingWhatsAppText(d: GuestBookingDone): string {
  return [
    "Bonjour SEN AURA TECH 👋",
    "Je viens d'envoyer une demande de réservation sur senauratech.com :",
    "",
    `🛠️ Professionnel : ${d.proName} (${d.proCategory})`,
    `📅 Date : ${d.date} à ${d.time}`,
    `📍 Adresse : ${d.address}`,
    `🔖 Référence : ${d.bookingId}`,
    "",
    `👤 ${d.fullName} · 📞 ${d.phone}`,
    "",
    "Pouvez-vous me tenir informé(e) de la confirmation ? Merci !",
  ].join("\n");
}

/** Écran de fin d'une réservation sans compte : créer son compte pour la suivre, ou continuer sur WhatsApp. */
export const BookingGuestDone: React.FC<{ done: GuestBookingDone; onCreateAccount: () => void }> = ({
  done,
  onCreateAccount,
}) => (
  <div className="space-y-4 text-center">
    <CheckCircle2 className="mx-auto h-12 w-12 text-success-500" aria-hidden="true" />
    <div>
      <p className="text-[17px] font-bold text-navy-900">Votre demande est envoyée !</p>
      <p className="mt-1 text-[13.5px] text-ink-600">
        {done.proName} · {done.date} à {done.time} · référence {done.bookingId}
        <br />
        Le professionnel vous rappelle au {done.phone} pour confirmer, sous 24 h.
      </p>
    </div>
    <div className="space-y-2 rounded-2xl bg-ink-50 p-4 text-left">
      <p className="text-[14px] font-bold text-navy-900">Suivez votre demande en un clic</p>
      <p className="text-[12.5px] text-ink-600">
        Créez votre compte avec ce numéro : il suffit de choisir un code. Votre réservation y apparaît tout de suite.
      </p>
      <Button fullWidth onClick={onCreateAccount} icon={<UserPlus className="h-4 w-4" />}>
        Créer mon compte pour suivre ma demande
      </Button>
      <Button
        fullWidth
        variant="outline"
        onClick={() => openExternal(supportWhatsAppLink(guestBookingWhatsAppText(done)))}
        icon={<MessageCircle className="h-4 w-4" />}
      >
        Continuer sur WhatsApp
      </Button>
    </div>
  </div>
);
