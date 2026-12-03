import React, { useRef, useState } from "react";
import { CheckCircle2, Clock, Eye, Headphones, Inbox, RefreshCw, Send } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  Dialog,
  Select,
  StatCard,
  Textarea,
  type BadgeTone,
  DataTable,
  type DataTableColumn,
  Notice,
} from "@/shared/ui";
import { ticketsApi } from "@/services/api/endpoints/tickets";
import { TICKET_STATUSES, ticketMessageSchema, ticketStatusSchema } from "@/services/api/contract/domains/quotes";
import { useValidatedForm, validate } from "@/shared/validation";
import { useSupportTickets } from "../../hooks/useAdminData";
import { BusinessStatus } from "@/shared/components/workspace/overviewHelpers";
import { timeAgo, POLE_LABELS, formatDate } from "@/shared/utils/format";
import { type AdminDashboardProps } from "../../types";

const PRIORITY_TONE: Record<string, BadgeTone> = {
  Basse: "neutral",
  Moyenne: "info",
  Haute: "warning",
  Urgente: "danger",
};
const status = (t: any) => String(t.status || "OUVERT").toUpperCase();

const STATUS_LABELS: Record<string, string> = { OUVERT: "Ouvert", EN_COURS: "En cours", RESOLU: "Résolu" };

/**
 * Tickets de support (ticketsApi) : liste, détail des échanges, réponse de l'équipe (ticketMessageSchema)
 * et changement de statut (ticketStatusSchema) — mêmes schémas que le serveur.
 */
export const AdminSupportTab: React.FC<AdminDashboardProps> = () => {
  const { tickets, loading, error, reload, replace } = useSupportTickets();
  const [detail, setDetailState] = useState<any | null>(null);
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const [actionOk, setActionOk] = useState("");
  const replyRef = useRef<HTMLFormElement>(null);
  const form = useValidatedForm(ticketMessageSchema);

  const setDetail = (t: any | null) => {
    setDetailState(t);
    setReply("");
    setActionError("");
    setActionOk("");
    form.setServerErrors(null);
  };

  const applyUpdate = (ticket: any, message: string) => {
    replace(ticket);
    setDetailState(ticket);
    setActionOk(message);
  };

  const sendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail) return;
    setActionError("");
    setActionOk("");
    await form.submit(
      { text: reply },
      async (data) => {
        setBusy(true);
        try {
          const res = await ticketsApi.reply(String(detail.id), data.text);
          if (!res.ok || !res.data?.ticket) {
            form.setServerErrors((res.data as any)?.fieldErrors);
            return setActionError(res.error || "Réponse non envoyée.");
          }
          setReply("");
          applyUpdate(res.data.ticket, "Réponse envoyée au client.");
        } finally {
          setBusy(false);
        }
      },
      replyRef.current,
    );
  };

  const changeStatus = async (next: string) => {
    if (!detail) return;
    setActionError("");
    setActionOk("");
    const checked = validate(ticketStatusSchema, { status: next });
    if (!checked.ok) return setActionError(checked.errors.status || "Statut invalide.");
    setBusy(true);
    try {
      const res = await ticketsApi.setStatus(String(detail.id), checked.data.status);
      if (!res.ok || !res.data?.ticket) return setActionError(res.error || "Statut non modifié.");
      applyUpdate(res.data.ticket, `Ticket passé au statut « ${STATUS_LABELS[next] ?? next} ».`);
    } finally {
      setBusy(false);
    }
  };

  const columns: DataTableColumn<any>[] = [
    {
      key: "subject",
      header: "Ticket",
      primary: true,
      render: (t) => (
        <span className="block min-w-0 max-w-[22rem]">
          <span className="block truncate font-semibold text-navy-900">{t.subject || "Sans objet"}</span>
          <span className="block text-[12.5px] text-ink-600">{t.id}</span>
        </span>
      ),
    },
    { key: "client", header: "Client", render: (t) => t.userName || "—" },
    { key: "pole", header: "Pôle", render: (t) => POLE_LABELS[t.pole] ?? t.pole ?? t.category ?? "—" },
    {
      key: "priority",
      header: "Priorité",
      render: (t) => (t.priority ? <Badge tone={PRIORITY_TONE[t.priority] ?? "neutral"}>{t.priority}</Badge> : "—"),
    },
    { key: "date", header: "Créé", className: "whitespace-nowrap", render: (t) => timeAgo(t.createdAt) || "—" },
    { key: "status", header: "Statut", render: (t) => <BusinessStatus status={status(t)} /> },
  ];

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
        description={
          detail ? `${detail.id} · ${detail.userName || "Client"} · ${formatDate(detail.createdAt)}` : undefined
        }
      >
        {detail && (
          <div className="space-y-4 text-[14px]">
            <div className="flex flex-wrap gap-2">
              <BusinessStatus status={status(detail)} />
              {detail.priority && (
                <Badge tone={PRIORITY_TONE[detail.priority] ?? "neutral"}>Priorité {detail.priority}</Badge>
              )}
            </div>
            {detail.description && <p className="whitespace-pre-line text-ink-700">{detail.description}</p>}
            {Array.isArray(detail.messages) && detail.messages.length > 0 ? (
              <ul className="space-y-2">
                {detail.messages.map((m: any, i: number) => (
                  <li key={i} className="rounded-2xl bg-ink-50 p-3">
                    <p className="text-[12px] text-ink-600">
                      <span className="font-semibold text-navy-900">{m.sender}</span> · {formatDate(m.timestamp)}
                    </p>
                    <p className="mt-1 whitespace-pre-line text-navy-900">{m.text}</p>
                  </li>
                ))}
              </ul>
            ) : (
              !detail.description && <p className="text-ink-600">Aucun message dans ce ticket.</p>
            )}

            <div className="space-y-3 border-t border-ink-100 pt-4">
              <Select
                name="status"
                label="Statut du ticket"
                value={status(detail)}
                disabled={busy}
                options={TICKET_STATUSES.map((v) => ({ value: v, label: STATUS_LABELS[v] }))}
                onChange={(e) => void changeStatus(e.target.value)}
              />
              <form ref={replyRef} noValidate onSubmit={sendReply} className="space-y-2">
                <Textarea
                  name="text"
                  label="Répondre au client"
                  rows={3}
                  maxLength={3000}
                  value={reply}
                  error={form.errors.text || undefined}
                  placeholder="Votre réponse (2 à 3 000 caractères)…"
                  onChange={(e) => {
                    setReply(e.target.value);
                    form.clearError("text");
                  }}
                />
                <div className="flex justify-end">
                  <Button type="submit" size="sm" icon={<Send className="h-4 w-4" />} loading={busy}>
                    Envoyer la réponse
                  </Button>
                </div>
              </form>
              {actionError && <Notice tone="error">{actionError}</Notice>}
              {actionOk && <Notice tone="success">{actionOk}</Notice>}
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
};
