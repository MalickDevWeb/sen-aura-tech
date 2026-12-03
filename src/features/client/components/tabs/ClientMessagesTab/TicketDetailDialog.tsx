import React from "react";
import { Dialog, Notice } from "@/shared/ui";
import type { ClientTicketDTO } from "@/services/api/contract/domains/workspace";
import { formatDate } from "@/shared/utils/format";
import { BusinessStatus } from "@/shared/components/workspace/overviewHelpers";

interface TicketDetailDialogProps {
  selected: ClientTicketDTO | null;
  onClose: () => void;
}

/** Détail d'un ticket : description et fil des réponses. */
export const TicketDetailDialog: React.FC<TicketDetailDialogProps> = ({ selected, onClose }) => (
  <Dialog
    open={!!selected}
    onClose={onClose}
    title={selected?.subject || "Ticket"}
    description={
      selected
        ? [selected.id, selected.category, formatDate(selected.createdAt, { withTime: true })]
            .filter(Boolean)
            .join(" · ")
        : undefined
    }
  >
    {selected && (
      <div className="space-y-4 text-[14px] text-ink-700">
        <BusinessStatus status={selected.status} />
        {selected.description && <p className="whitespace-pre-line leading-relaxed">{selected.description}</p>}
        {selected.messages.length > 0 ? (
          <ul className="space-y-2">
            {selected.messages.map((m, i) => (
              <li key={`${m.timestamp}-${i}`} className="rounded-2xl bg-ink-50 px-4 py-3">
                <p className="text-[12px] font-semibold text-navy-900">
                  {m.sender}{" "}
                  <span className="font-normal text-ink-500">· {formatDate(m.timestamp, { withTime: true })}</span>
                </p>
                <p className="mt-1 whitespace-pre-line">{m.text}</p>
              </li>
            ))}
          </ul>
        ) : (
          <Notice tone="info">Pas encore de réponse : notre équipe traite votre demande.</Notice>
        )}
      </div>
    )}
  </Dialog>
);
