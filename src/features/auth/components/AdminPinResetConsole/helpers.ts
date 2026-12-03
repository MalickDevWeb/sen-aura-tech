import { getWhatsAppLink, generateResetPinWhatsAppMsg } from "@/services/notifications/whatsappHelper";
import type { UserRole } from "@/services/api/contract/types";

export interface ResetLog {
  id: string;
  phone: string;
  fullName: string;
  newPin: string;
  role: UserRole;
  timestamp: string;
}

export const ROLE_LABELS: Record<string, string> = {
  CLIENT: "Client",
  PROFESSIONAL: "Prestataire pro",
  FORMATEUR: "Formateur",
  VENDEUR: "Vendeur",
  AMBASSADOR: "Ambassadeur",
  ADMIN: "Administrateur",
};

/** Ouvre WhatsApp avec le message contenant le nouveau code PIN. */
export const sendWhatsApp = (name: string, phoneNumber: string, pin: string, r: UserRole) => {
  window.open(
    getWhatsAppLink(phoneNumber, generateResetPinWhatsAppMsg(name, phoneNumber, pin, r)),
    "_blank",
    "noopener,noreferrer",
  );
};
