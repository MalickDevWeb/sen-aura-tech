import React, { useCallback, useState } from "react";
import { LifeBuoy, Plus, Eye } from "lucide-react";
import type { ClientTicketDTO } from "@/services/api/contract/domains/workspace";
import { Button, EmptyState, CellText, DataTable, Notice, type DataTableColumn } from "@/shared/ui";
import { TabHeader } from "@/shared/components/workspace";
import { formatDate } from "@/shared/utils/format";
import { BusinessStatus } from "@/shared/components/workspace/overviewHelpers";
import { useTicketForm } from "./useTicketForm";
import { TicketFormDialog } from "./TicketFormDialog";
import { TicketDetailDialog } from "./TicketDetailDialog";
import { SupportContactCard } from "./SupportContactCard";

interface ClientMessagesTabProps {
  /** Tickets du compte (GET /api/client/tickets) */
  tickets: ClientTicketDTO[];
  loading?: boolean;
  /** Rechargement des données après la création d'un ticket ou une réponse */
  onTicketCreated?: () => void;
}

const columns: DataTableColumn<ClientTicketDTO>[] = [
  {
    key: "subject",
    header: "Demande",
    primary: true,
    render: (t) => (
      <CellText
        icon={<LifeBuoy className="h-4 w-4" />}
        title={t.subject || "Demande de support"}
        sub={[t.id, t.category].filter(Boolean).join(" · ")}
      />
    ),
  },
  { key: "date", header: "Date", render: (t) => formatDate(t.createdAt) || "—" },
  { key: "status", header: "Statut", aside: true, render: (t) => <BusinessStatus status={t.status} /> },
];

export const ClientMessagesTab: React.FC<ClientMessagesTabProps> = ({ tickets, loading, onTicketCreated }) => {
  const [selected, setSelected] = useState<ClientTicketDTO | null>(null);
  const ticketForm = useTicketForm(onTicketCreated);
  const { form, setFormError, setFormOpen, success } = ticketForm;

  const closeDetail = useCallback(() => setSelected(null), []);

  const myTickets = tickets;

  return (
    <div className="space-y-5">
      <TabHeader
        title="Messages & support"
        count={myTickets.length}
        subtitle="Posez une question sur un devis, une commande ou une intervention : notre équipe vous répond."
        actions={
          <Button
            size="sm"
            icon={<Plus className="h-4 w-4" />}
            onClick={() => {
              setFormError("");
              form.setServerErrors(null);
              setFormOpen(true);
            }}
          >
            Nouveau ticket
          </Button>
        }
      />

      {success && <Notice tone="success">{success}</Notice>}

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-3">
        <div className="min-w-0 lg:col-span-2">
          <DataTable
            label="Mes tickets de support"
            rows={myTickets}
            rowKey={(t) => t.id}
            loading={loading}
            columns={columns}
            actions={(t) => (
              <Button size="sm" variant="outline" icon={<Eye className="h-4 w-4" />} onClick={() => setSelected(t)}>
                Voir
              </Button>
            )}
            empty={
              <EmptyState
                icon={<LifeBuoy className="h-5 w-5" />}
                title="Aucun ticket pour le moment"
                text="Ouvrez un ticket et suivez ici la réponse de notre équipe."
                action={
                  <Button size="sm" onClick={() => setFormOpen(true)}>
                    Ouvrir un ticket
                  </Button>
                }
              />
            }
          />
        </div>

        <SupportContactCard />
      </div>

      <TicketFormDialog state={ticketForm} />
      <TicketDetailDialog
        selected={selected}
        onClose={closeDetail}
        onUpdated={(ticket) => {
          setSelected(ticket);
          onTicketCreated?.();
        }}
      />
    </div>
  );
};
