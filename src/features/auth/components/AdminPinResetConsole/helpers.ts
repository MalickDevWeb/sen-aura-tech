import { openExternal, resetPinMessage, whatsappLink } from "@/services/notifications";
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
  openExternal(whatsappLink(phoneNumber, resetPinMessage(name, phoneNumber, pin, r)));
};
