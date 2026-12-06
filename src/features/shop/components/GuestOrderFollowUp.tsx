import React from "react";
import { MessageCircle, UserPlus } from "lucide-react";
import { Button } from "@/shared/ui";
import { guestContact, useSiteNav } from "@/shared/shell";
import { openExternal, supportWhatsAppLink } from "@/services/notifications";
import type { CheckoutResponseDTO } from "@/services/api/contract/domains/shop.types";

/** Message prérempli envoyé sur le WhatsApp de SEN AURA TECH : le numéro de la commande et le contact. */
export function guestOrderWhatsAppText(result: CheckoutResponseDTO): string {
  const { order } = result;
  return [
    "Bonjour SEN AURA TECH 👋",
    "Je viens de passer une commande sur senauratech.com :",
    "",
    `🔖 Commande : ${order.id}`,
    `👤 ${order.userName} · 📞 ${order.customerPhone}`,
    "",
    "Pouvez-vous me tenir informé(e) de la livraison ? Merci !",
  ].join("\n");
}

/**
 * Fin d'une commande sans compte : créer son compte (même numéro, il suffit de choisir un code) pour la retrouver
 * dans « Mes commandes », ou continuer sur WhatsApp. Le rattachement se fait à la connexion (24 h, ce navigateur).
 */
export const GuestOrderFollowUp: React.FC<{ result: CheckoutResponseDTO; onClose: () => void }> = ({
  result,
  onClose,
}) => {
  const { openAuth } = useSiteNav();
  const createAccount = () => {
    guestContact.save({ fullName: result.order.userName || "", phone: result.order.customerPhone || "" });
    onClose();
    openAuth();
  };
  return (
    <div className="mt-4 space-y-2 rounded-2xl bg-ink-50 p-4 text-left">
      <p className="text-[14px] font-bold text-navy-900">Suivez votre commande en un clic</p>
      <p className="text-[12.5px] text-ink-600">
        Créez votre compte avec ce numéro dans les 24 h : il suffit de choisir un code. Votre commande y apparaît tout
        de suite, rubrique « Mes commandes ».
      </p>
      <Button fullWidth onClick={createAccount} icon={<UserPlus className="h-4 w-4" />}>
        Créer mon compte pour suivre ma commande
      </Button>
      <Button
        fullWidth
        variant="outline"
        onClick={() => openExternal(supportWhatsAppLink(guestOrderWhatsAppText(result)))}
        icon={<MessageCircle className="h-4 w-4" />}
      >
        Continuer sur WhatsApp
      </Button>
    </div>
  );
};
