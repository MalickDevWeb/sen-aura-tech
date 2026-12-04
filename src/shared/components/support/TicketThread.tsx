/**
 * Fil d'un ticket de support et zone de réponse, communs à l'espace client et à l'administration.
 * Un ticket anonymisé (demandeur supprimé), résolu ou plein (100 messages) n'affiche pas le formulaire mais
 * la raison, avec le message du contrat ; le refus renvoyé par le serveur est affiché de la même façon.
 */
import React from "react";
import { Send } from "lucide-react";
import type { SupportTicketDTO } from "@/services/api/contract/domains/quotes";
import {
  TICKET_LOCK_MESSAGES,
  TICKET_MAX_MESSAGES,
  ticketMessagesLeft,
  ticketReplyLock,
  type TicketLock,
} from "@/domains/support";
import { Button, Notice, Textarea } from "@/shared/ui";
import { formatDate } from "@/shared/utils/format";
import type { TicketReplyState } from "./useTicketReply";

type Thread = Pick<SupportTicketDTO, "messages">;

export const TicketThread: React.FC<{ ticket: Thread; empty?: React.ReactNode }> = ({ ticket, empty }) =>
  ticket.messages.length > 0 ? (
    <ul className="space-y-2">
      {ticket.messages.map((m, i) => (
        <li key={`${m.timestamp}-${i}`} className="rounded-2xl bg-ink-50 px-4 py-3">
          <p className="text-[12px] font-semibold text-navy-900">
            {m.sender} <span className="font-normal text-ink-500">· {formatDate(m.timestamp, { withTime: true })}</span>
          </p>
          <p className="mt-1 whitespace-pre-line text-ink-700">{m.text}</p>
        </li>
      ))}
    </ul>
  ) : (
    <>{empty}</>
  );

const LOCK_TITLES: Record<TicketLock, string> = {
  ANONYMISE: "Compte supprimé",
  RESOLU: "Ticket résolu",
  PLEIN: `Ticket plein (${TICKET_MAX_MESSAGES} messages)`,
};

/** Raison pour laquelle le ticket n'accepte plus de réponse. */
export const TicketLockNotice: React.FC<{ lock: TicketLock; className?: string }> = ({ lock, className }) => (
  <Notice tone={lock === "RESOLU" ? "info" : "warning"} title={LOCK_TITLES[lock]} className={className}>
    {TICKET_LOCK_MESSAGES[lock]}
  </Notice>
);

interface TicketReplyBoxProps {
  ticket: SupportTicketDTO;
  state: TicketReplyState;
  label: string;
}

export const TicketReplyBox: React.FC<TicketReplyBoxProps> = ({ ticket, state, label }) => {
  const lock = state.serverLock ?? ticketReplyLock(ticket);
  if (lock) return <TicketLockNotice lock={lock} />;
  const left = ticketMessagesLeft(ticket);
  return (
    <form ref={state.formRef} noValidate onSubmit={(e) => void state.submit(ticket.id, e)} className="space-y-2">
      <Textarea
        name="text"
        label={label}
        rows={3}
        maxLength={3000}
        value={state.text}
        error={state.fieldError || undefined}
        hint={
          left <= 10
            ? `Encore ${left} message${left > 1 ? "s" : ""} possible${left > 1 ? "s" : ""} dans ce ticket.`
            : undefined
        }
        placeholder="Votre message (2 à 3 000 caractères)…"
        onChange={(e) => state.change(e.target.value)}
      />
      {state.error && <Notice tone="error">{state.error}</Notice>}
      <div className="flex justify-end">
        <Button type="submit" size="sm" icon={<Send className="h-4 w-4" />} loading={state.busy}>
          Envoyer
        </Button>
      </div>
    </form>
  );
};
