import React from "react";
import { CheckCircle2, Clock, Eye, Headphones, Inbox, RefreshCw } from "lucide-react";
import { Badge, Button, Card, CardHeader, Dialog, Select, StatCard, DataTable, Notice } from "@/shared/ui";
import { TicketReplyBox, TicketThread } from "@/shared/components/support";
import { TICKET_STATUSES } from "@/services/api/contract/domains/quotes";
import { useSupportTickets } from "../../../hooks/useAdminData";
import { BusinessStatus } from "@/shared/components/workspace/overviewHelpers";
import { formatDate } from "@/shared/utils/format";
import { type AdminDashboardProps } from "../../../types";
import { PRIORITY_TONE, STATUS_LABELS, requester, status, ticketColumns as columns } from "./columns";
import { useTicketDetail } from "./useTicketDetail";
import { useCan, useIsSuperAdmin } from "@/shared/shell";

/**
 * Tickets de support (ticketsApi) : liste, détail des échanges, réponse de l'équipe (ticketMessageSchema)
 * et changement de statut (ticketStatusSchema) — mêmes schémas que le serveur. Ticket anonymisé (demandeur
 * supprimé) ou plein (100 messages) : la raison remplace le formulaire de réponse.
 */
export const AdminSupportTab: React.FC<AdminDashboardProps> = () => {
  const { tickets, loading, error, reload, replace } = useSupportTickets();
  const { detail, setDetail, reply, busy, actionError, actionOk, changeStatus } = useTicketDetail(replace);
  const canEdit = useCan("support.tickets", "modifier");
  // La réponse au client n'a pas de permission d'équipe dans le contrat : réservée au super-administrateur
  const canReply = useIsSuperAdmin();

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-3">
        <StatCard
          icon={<Inbox className="h-5 w-5" />}
          value={tickets.filter((t) => status(t) === "OUVERT").length}
          label="Ouverts"
          tone="gold"
        />
        <StatCard
          icon={<Clock className="h-5 w-5" />}
          value={tickets.filter((t) => status(t) === "EN_COURS").length}
          label="En cours"
          tone="info"
        />
        <StatCard
          icon={<CheckCircle2 className="h-5 w-5" />}
          value={tickets.filter((t) => status(t) === "RESOLU").length}
          label="Résolus"
          tone="success"
        />
      </div>

      {error && (
        <Notice tone="error">
          Tickets indisponibles : {error}{" "}
          <button type="button" onClick={reload} className="font-semibold underline">
            Réessayer
          </button>
        </Notice>
      )}

      <Card padding="lg">
        <CardHeader
          title={`Tickets de support (${tickets.length})`}
          action={
            <Button
              size="sm"
              variant="ghost"
              icon={<RefreshCw className="h-4 w-4" />}
              onClick={reload}
              loading={loading}
            >
              Actualiser
            </Button>
          }
        />
        <DataTable
          pageSize={10}
          label="Tickets de support"
          rows={tickets}
          loading={loading && !tickets.length}
          rowKey={(t) => String(t.id)}
          columns={columns}
          searchText={(t) => `${t.id} ${t.subject ?? ""} ${t.userName ?? ""}`}
          searchPlaceholder="Objet, client ou n° de ticket…"
          filters={[
            { id: "ALL", label: "Tous" },
            { id: "OUVERT", label: "Ouverts", match: (t) => status(t) === "OUVERT" },
            { id: "EN_COURS", label: "En cours", match: (t) => status(t) === "EN_COURS" },
            { id: "RESOLU", label: "Résolus", match: (t) => status(t) === "RESOLU" },
          ]}
          actions={[{ label: "Voir le ticket", icon: <Eye className="h-4 w-4" />, onClick: setDetail }]}
          empty={{
            icon: <Headphones className="h-5 w-5" />,
            title: "Aucun ticket",
            text: "Les demandes d'assistance des clients apparaîtront ici.",
          }}
        />
      </Card>

      <Dialog
        open={!!detail}
        onClose={() => setDetail(null)}
        size="lg"
        title={detail?.subject || "Ticket"}
        description={detail ? `${detail.id} · ${requester(detail)} · ${formatDate(detail.createdAt)}` : undefined}
      >
        {detail && (
          <div className="space-y-4 text-[14px]">
            <div className="flex flex-wrap gap-2">
              <BusinessStatus status={status(detail)} />
              {detail.priority && (
                <Badge tone={PRIORITY_TONE[detail.priority] ?? "neutral"}>Priorité {detail.priority}</Badge>
              )}
              {detail.anonymizedAt && <Badge tone="neutral">Compte supprimé</Badge>}
            </div>
            <TicketThread ticket={detail} empty={<p className="text-ink-600">Aucun message dans ce ticket.</p>} />

            <div className="space-y-3 border-t border-ink-100 pt-4">
              {/* Sans « support.tickets : modifier » : statut en lecture seule (badge ci-dessus), pas de liste. */}
              {canEdit && (
                <Select
                  name="status"
                  label="Statut du ticket"
                  value={status(detail)}
                  disabled={busy || !!detail.anonymizedAt}
                  hint={detail.anonymizedAt ? "Ticket anonymisé : son statut ne peut plus changer." : undefined}
                  options={TICKET_STATUSES.map((v) => ({ value: v, label: STATUS_LABELS[v] }))}
                  onChange={(e) => void changeStatus(e.target.value)}
                />
              )}
              {canReply && <TicketReplyBox ticket={detail} state={reply} label="Répondre au client" />}
              {actionError && <Notice tone="error">{actionError}</Notice>}
              {actionOk && <Notice tone="success">{actionOk}</Notice>}
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
};
