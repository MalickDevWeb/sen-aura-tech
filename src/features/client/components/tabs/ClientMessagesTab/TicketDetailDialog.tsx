import React, { useEffect } from "react";
import { Dialog, Notice } from "@/shared/ui";
import type { ClientTicketDTO } from "@/services/api/contract/domains/workspace";
import { formatDate } from "@/shared/utils/format";
import { BusinessStatus } from "@/shared/components/workspace/overviewHelpers";
import { TicketReplyBox, TicketThread, useTicketReply } from "@/shared/components/support";

interface TicketDetailDialogProps {
  selected: ClientTicketDTO | null;
  onClose: () => void;
  /** Ticket mis à jour par le serveur après une réponse */
  onUpdated: (ticket: ClientTicketDTO) => void;
}

/**
 * Détail d'un ticket : fil des échanges et réponse du client. Ticket résolu ou plein (100 messages) : la raison
 * remplace le formulaire, avec le message du serveur.
 */
export const TicketDetailDialog: React.FC<TicketDetailDialogProps> = ({ selected, onClose, onUpdated }) => {
  const reply = useTicketReply(onUpdated);
  const { reset } = reply;
  const selectedId = selected?.id;

  useEffect(() => {
    reset();
  }, [selectedId, reset]);

  return (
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
          <TicketThread
            ticket={selected}
            empty={<Notice tone="info">Pas encore de réponse : notre équipe traite votre demande.</Notice>}
          />
          <div className="border-t border-ink-100 pt-4">
            <TicketReplyBox ticket={selected} state={reply} label="Ajouter un message" />
          </div>
        </div>
      )}
    </Dialog>
  );
};
