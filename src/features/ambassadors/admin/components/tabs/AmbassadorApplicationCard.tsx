import React from "react";
import { Eye, Mail, Phone, Trash2 } from "lucide-react";
import { Badge, Button, Card } from "@/shared/ui";
import type { AmbassadorApplicationDTO } from "@/services/api/contracts";
import { AmbassadorStatusBadge } from "../../../components/AmbassadorStatusBadge";
import {
  ambassadorRefusedMessage,
  ambassadorSuspendedMessage,
  ambassadorValidatedMessage,
} from "@/services/notifications";
import { WhatsAppNotifyButton } from "@/shared/components/WhatsAppNotifyButton";

interface AmbassadorApplicationCardProps {
  application: AmbassadorApplicationDTO;
  selected: boolean;
  canDelete: boolean;
  canDecide: boolean;
  onSelect: () => void;
  onDetails: () => void;
  onReject: () => void;
  onValidate: () => void;
  onTrash: () => void;
}

function decisionMessage(application: AmbassadorApplicationDTO): string {
  if (application.status === "VALIDE")
    return ambassadorValidatedMessage(application.fullName, application.ambassadorCode);
  if (application.status === "REFUSE") return ambassadorRefusedMessage(application.fullName, application.feedbackNotes);
  if (application.status === "SUSPENDU")
    return ambassadorSuspendedMessage(application.fullName, application.ambassadorCode, application.feedbackNotes);
  return "";
}

export const AmbassadorApplicationCard: React.FC<AmbassadorApplicationCardProps> = ({
  application,
  selected,
  canDelete,
  canDecide,
  onSelect,
  onDetails,
  onReject,
  onValidate,
  onTrash,
}) => (
  <Card as="li" className={`flex flex-col ${selected ? "border-gold-400! bg-gold-50/70!" : ""}`}>
    <div className="flex items-start justify-between gap-3">
      {canDelete && (
        <input
          type="checkbox"
          checked={selected}
          onChange={onSelect}
          aria-label={`Sélectionner ${application.fullName}`}
          className="mt-1 h-4 w-4 shrink-0 cursor-pointer rounded border-ink-300 accent-navy-900"
        />
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15.5px] font-bold text-navy-900">{application.fullName}</p>
        <p className="truncate text-[13px] text-ink-600">
          {application.profession || "—"} · {application.city || "—"}
        </p>
      </div>
      <AmbassadorStatusBadge status={application.status} />
    </div>
    <ul className="mt-3 space-y-1.5 text-[13px] text-ink-700">
      <li className="flex items-center gap-2">
        <Phone className="h-4 w-4 shrink-0 text-gold-600" aria-hidden="true" />
        {application.phone}
      </li>
      <li className="flex items-center gap-2">
        <Mail className="h-4 w-4 shrink-0 text-gold-600" aria-hidden="true" />
        <span className="truncate">{application.email}</span>
      </li>
    </ul>
    {application.motivation && (
      <p className="mt-3 line-clamp-2 text-[13px] italic text-ink-600">« {application.motivation} »</p>
    )}
    {application.status === "VALIDE" && (
      <div className="mt-3 flex flex-wrap gap-1.5">
        {application.ambassadorCode && <Badge tone="navy">{application.ambassadorCode}</Badge>}
        <Badge tone="gold">
          {application.tier || "—"} · {application.commissionRatePercent ?? "—"} %
        </Badge>
      </div>
    )}
    <div className="mt-auto pt-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-ink-100 pt-3">
        <Button size="sm" variant="ghost" onClick={onDetails} icon={<Eye className="h-4 w-4" />}>
          Dossier
        </Button>
        {canDecide && application.status === "EN_ATTENTE" && (
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={onReject}>
              Refuser
            </Button>
            <Button size="sm" onClick={onValidate}>
              Valider
            </Button>
          </div>
        )}
        <WhatsAppNotifyButton phone={application.phone} message={decisionMessage(application)} />
        {canDelete && (
          <Button
            size="sm"
            variant="ghost"
            aria-label={`Mettre la candidature de ${application.fullName} dans la corbeille`}
            icon={<Trash2 className="h-4 w-4" />}
            onClick={onTrash}
          />
        )}
      </div>
    </div>
  </Card>
);
