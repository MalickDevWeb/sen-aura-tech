/**
 * « Prévenir sur WhatsApp » : ouvre WhatsApp vers la personne concernée avec un message prérempli (validation,
 * refus, versement…). Rien n'est affiché si son numéro (ou le message) est absent : on n'écrit jamais au mauvais destinataire.
 */
import React from "react";
import { MessageCircle } from "lucide-react";
import { personWhatsAppLink } from "@/services/notifications";
import { buttonClass, type DataTableAction } from "@/shared/ui";

interface WhatsAppNotifyButtonProps {
  phone: string | null | undefined;
  message: string;
  label?: string;
}

export const WhatsAppNotifyButton: React.FC<WhatsAppNotifyButtonProps> = ({
  phone,
  message,
  label = "Prévenir sur WhatsApp",
}) => {
  const href = personWhatsAppLink(phone, message);
  if (!href || !message) return null;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={buttonClass("soft", "sm")}>
      <MessageCircle className="h-4 w-4" aria-hidden="true" /> {label}
    </a>
  );
};

/**
 * Même action dans une ligne de tableau (DataTable) : masquée si la personne n'a pas de numéro ou si aucun message
 * ne correspond à son statut (ex. demande encore à l'étude).
 */
export function whatsAppNotifyAction<T>(
  phone: (row: T) => string | null | undefined,
  message: (row: T) => string,
): DataTableAction<T> {
  const link = (row: T) => {
    const text = message(row);
    return text ? personWhatsAppLink(phone(row), text) : "";
  };
  return {
    label: "Prévenir sur WhatsApp",
    icon: <MessageCircle className="h-4 w-4" />,
    hidden: (row) => !link(row),
    href: link,
    onClick: () => {},
  };
}
