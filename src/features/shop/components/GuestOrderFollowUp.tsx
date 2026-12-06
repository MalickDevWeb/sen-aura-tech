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
    <div className="mt-4 rounded-2xl border border-gold-500/30 bg-gold-500/5 p-3.5">
      <p className="text-[13px] text-ink-700">
        <span className="font-bold text-navy-900">Suivez votre commande :</span> créez votre compte avec ce numéro (24
        h), elle apparaîtra dans « Mes commandes ».
      </p>
      <div className="mt-2.5 flex flex-wrap gap-2">
        <Button size="sm" className="flex-1" onClick={createAccount} icon={<UserPlus className="h-4 w-4" />}>
          Créer mon compte
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="flex-1"
          onClick={() => openExternal(supportWhatsAppLink(guestOrderWhatsAppText(result)))}
          icon={<MessageCircle className="h-4 w-4" />}
        >
          WhatsApp
        </Button>
      </div>
    </div>
  );
};
