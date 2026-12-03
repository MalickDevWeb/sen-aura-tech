import React, { useCallback, useState } from "react";
import { LifeBuoy, Plus, MessageCircle, Mail, Eye } from "lucide-react";
import { store } from "@/shared/state/store";
import { ticketsApi } from "@/services/api/endpoints/tickets";
import { ticketCreateSchema } from "@/services/api/contract/domains/quotes";
import { CLIENT_TICKET_CATEGORIES, type ClientTicketDTO } from "@/services/api/contract/domains/workspace";
import { useValidatedForm } from "@/shared/validation";
import { getActiveSystemConfig } from "@/config/system-config";
import { getWhatsAppLink } from "@/services/notifications/whatsappHelper";
import {
  Button,
  Card,
  Dialog,
  EmptyState,
  Input,
  Select,
  Textarea,
  buttonClass,
  CellText,
  DataTable,
  Notice,
  type DataTableColumn,
} from "@/shared/ui";
import { TabHeader } from "@/shared/components/workspace";
import { formatDate } from "@/shared/utils/format";
import { BusinessStatus } from "@/shared/components/workspace/overviewHelpers";

interface ClientMessagesTabProps {
  /** Tickets du compte (GET /api/client/tickets) */
  tickets: ClientTicketDTO[];
  loading?: boolean;
  /** Rechargement des données après la création d'un ticket */
  onTicketCreated?: () => void;
}

const CATEGORIES = CLIENT_TICKET_CATEGORIES.map((c) => ({ value: c, label: c }));

export const ClientMessagesTab: React.FC<ClientMessagesTabProps> = ({ tickets, loading, onTicketCreated }) => {
  const user = store.currentUser;
  const [formOpen, setFormOpen] = useState(false);
  const [selected, setSelected] = useState<any | null>(null);
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState<string>(CATEGORIES[0].value);
  const [description, setDescription] = useState("");
  const [sending, setSending] = useState(false);
  const [formError, setFormError] = useState("");
  const [success, setSuccess] = useState("");
  const form = useValidatedForm(ticketCreateSchema);

  const closeForm = useCallback(() => setFormOpen(false), []);
  const closeDetail = useCallback(() => setSelected(null), []);

  const myTickets = tickets;

  const contacts = getActiveSystemConfig().contacts;

  /** Nouveau ticket : validé par ticketCreateSchema (contrat support : formulaire ET serveur), puis POST /api/tickets. */
  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const root = e.currentTarget;
    setFormError("");
    void form.submit(
      { subject, category, description },
      async (input) => {
        setSending(true);
        try {
          const res = await ticketsApi.create(input);
          if (!res.ok) {
            form.setServerErrors((res.data as any)?.fieldErrors);
            setFormError(res.error || "Votre demande n'a pas pu être envoyée.");
            return;
          }
          setSuccess(
            `Ticket ${res.data?.ticket?.id ?? ""} envoyé : notre équipe vous répond rapidement.`.replace("  ", " "),
          );
          setSubject("");
          setDescription("");
          setFormOpen(false);
          onTicketCreated?.();
        } finally {
          setSending(false);
        }
      },
      root,
    );
  };

  const columns: DataTableColumn<any>[] = [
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
    { key: "date", header: "Date", render: (t) => formatDate(t.createdAt || t.created_at) || "—" },
    { key: "status", header: "Statut", aside: true, render: (t) => <BusinessStatus status={t.status} /> },
  ];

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

        <Card className="min-w-0">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy-50 text-navy-700">
            <MessageCircle className="h-5 w-5" />
          </span>
          <h3 className="mt-3 text-[16px] font-bold text-navy-900">Besoin d'une réponse rapide ?</h3>
          <p className="mt-1 text-[13.5px] text-ink-600">Écrivez-nous directement sur WhatsApp ou par e-mail.</p>
          <div className="mt-4 space-y-2">
            {contacts?.whatsapp && (
              <a
                href={getWhatsAppLink(
                  contacts.whatsapp,
                  `Bonjour SEN AURA TECH, je suis ${user.fullName || "client"} et j'ai besoin d'aide.`,
                )}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonClass("primary", "sm", "w-full")}
              >
                <MessageCircle className="h-4 w-4" />
                WhatsApp {contacts.whatsapp}
              </a>
            )}
            {(contacts?.supportEmail || contacts?.email) && (
              <a
                href={`mailto:${contacts.supportEmail || contacts.email}`}
                className={buttonClass("outline", "sm", "w-full")}
              >
                <Mail className="h-4 w-4" />
                {contacts.supportEmail || contacts.email}
              </a>
            )}
          </div>
        </Card>
      </div>

      <Dialog
        open={formOpen}
        onClose={closeForm}
        title="Nouveau ticket de support"
        description="Décrivez votre demande : la réponse apparaîtra dans cet onglet."
      >
        <form onSubmit={submit} noValidate className="space-y-4">
          {formError && <Notice tone="error">{formError}</Notice>}
          <Input
            label="Objet"
            name="subject"
            required
            value={subject}
            error={form.errors.subject}
            onChange={(e) => {
              setSubject(e.target.value);
              form.clearError("subject");
            }}
            maxLength={150}
            placeholder="Ex : Suivi de ma commande n° 1234"
          />
          <Select
            label="Catégorie"
            name="category"
            options={CATEGORIES}
            value={category}
            error={form.errors.category}
            onChange={(e) => {
              setCategory(e.target.value);
              form.clearError("category");
            }}
          />
          <Textarea
            label="Votre message"
            name="description"
            required
            rows={5}
            value={description}
            error={form.errors.description}
            onChange={(e) => {
              setDescription(e.target.value);
              form.clearError("description");
            }}
            maxLength={3000}
            placeholder="Expliquez votre besoin, avec les références utiles (devis, commande…)."
          />
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="ghost" onClick={closeForm}>
              Annuler
            </Button>
            <Button type="submit" loading={sending}>
              Envoyer le ticket
            </Button>
          </div>
        </form>
      </Dialog>

      <Dialog
        open={!!selected}
        onClose={closeDetail}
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
            {Array.isArray(selected.messages) && selected.messages.length > 0 ? (
              <ul className="space-y-2">
                {selected.messages.map((m: any, i: number) => (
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
    </div>
  );
};
