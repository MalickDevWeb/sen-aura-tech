import React from "react";
import { Check, X, Play, CheckCircle2, MessageCircle } from "lucide-react";
import type { MyBookingDTO } from "@/services/api/contract/domains/shop.types";
import { getWhatsAppLink } from "@/services/notifications/whatsappHelper";
import { Button, buttonClass } from "@/shared/ui";
import type { BookingStatus } from "./bookingColumns";

interface BookingRowActionsProps {
  booking: MyBookingDTO;
  actionLoading: string | null;
  onSetStatus: (id: string, status: BookingStatus) => void;
  onRefuse: (booking: MyBookingDTO) => void;
}

/** Actions d'une réservation selon son statut, plus le contact WhatsApp du client. */
export const BookingRowActions: React.FC<BookingRowActionsProps> = ({
  booking: b,
  actionLoading,
  onSetStatus,
  onRefuse,
}) => {
  const busy = actionLoading === `booking:${b.id}`;
  const phone = (b.clientPhone || "").replace(/\s+/g, "");
  return (
    <>
      {b.status === "EN_ATTENTE" && (
        <>
          <Button
            size="sm"
            variant="secondary"
            icon={<Check className="h-4 w-4" />}
            loading={busy}
            onClick={() => onSetStatus(b.id, "CONFIRMEE")}
          >
            Accepter
          </Button>
          <Button
            size="sm"
            variant="ghost"
            icon={<X className="h-4 w-4" />}
            disabled={busy}
            onClick={() => onRefuse(b)}
          >
            Refuser
          </Button>
        </>
      )}
      {b.status === "CONFIRMEE" && (
        <Button
          size="sm"
          icon={<Play className="h-4 w-4" />}
          loading={busy}
          onClick={() => onSetStatus(b.id, "EN_COURS")}
        >
          Démarrer
        </Button>
      )}
      {b.status === "EN_COURS" && (
        <Button
          size="sm"
          variant="secondary"
          icon={<CheckCircle2 className="h-4 w-4" />}
          loading={busy}
          onClick={() => onSetStatus(b.id, "TERMINEE")}
        >
          Terminer
        </Button>
      )}
      {phone && b.status !== "ANNULEE" && (
        <a
          href={getWhatsAppLink(
            phone,
            `Bonjour ${b.clientName || ""}, je suis le technicien réservé sur SEN AURA TECH (réservation ${b.id}).`,
          )}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonClass("outline", "icon", "h-9 w-9")}
          aria-label={`Écrire à ${b.clientName || "le client"} sur WhatsApp`}
        >
          <MessageCircle className="h-4 w-4" />
        </a>
      )}
    </>
  );
};
