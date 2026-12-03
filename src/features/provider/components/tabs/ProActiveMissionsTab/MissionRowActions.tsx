import React from "react";
import { Phone, MessageCircle, ArrowRight, CheckCircle2 } from "lucide-react";
import { getWhatsAppLink } from "@/services/notifications/whatsappHelper";
import { Button, buttonClass } from "@/shared/ui";
import type { Mission } from "../../../hooks/useProDashboard";
import { NEXT_STEP } from "../../MissionStatusBadge";
import type { ProActiveMissionsTabProps } from "./types";

interface MissionRowActionsProps {
  mission: Mission;
  actionLoading: string | null;
  onUpdateStep: ProActiveMissionsTabProps["onUpdateStep"];
  onClose: (mission: Mission) => void;
}

/** Actions d'une ligne : étape suivante ou clôture, appel et WhatsApp du client. */
export const MissionRowActions: React.FC<MissionRowActionsProps> = ({
  mission: m,
  actionLoading,
  onUpdateStep,
  onClose,
}) => {
  const next = NEXT_STEP[m.status];
  const phone = (m.clientPhone || "").replace(/\s+/g, "");
  return (
    <>
      {next ? (
        <Button
          size="sm"
          iconRight={<ArrowRight className="h-4 w-4" />}
          loading={actionLoading === m.id}
          onClick={() => onUpdateStep(m.id, next.status)}
        >
          {next.label}
        </Button>
      ) : (
        <Button size="sm" variant="secondary" icon={<CheckCircle2 className="h-4 w-4" />} onClick={() => onClose(m)}>
          Clôturer
        </Button>
      )}
      {phone && (
        <>
          <a
            href={`tel:${phone}`}
            className={buttonClass("outline", "icon", "h-9 w-9")}
            aria-label={`Appeler ${m.clientName || "le client"}`}
          >
            <Phone className="h-4 w-4" />
          </a>
          <a
            href={getWhatsAppLink(
              phone,
              `Bonjour ${m.clientName || ""}, je suis le technicien SEN AURA TECH en charge de votre intervention « ${m.title} ».`,
            )}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonClass("outline", "icon", "h-9 w-9")}
            aria-label={`Écrire à ${m.clientName || "le client"} sur WhatsApp`}
          >
            <MessageCircle className="h-4 w-4" />
          </a>
        </>
      )}
    </>
  );
};
