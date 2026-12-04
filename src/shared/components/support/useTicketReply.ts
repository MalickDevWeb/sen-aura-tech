/**
 * Réponse à un ticket de support (client ou administration) : même schéma que le serveur (ticketMessageSchema),
 * puis POST /api/tickets/:id/messages. Les refus du contrat (ticket anonymisé 409, résolu 409, plein 422) sont
 * gardés à part pour être affichés clairement à la place du formulaire.
 */
import type React from "react";
import { useCallback, useRef, useState } from "react";
import { ticketsApi } from "@/services/api/endpoints/tickets";
import { ticketMessageSchema, type SupportTicketDTO } from "@/services/api/contract/domains/quotes";
import { TICKET_LOCK_MESSAGES, type TicketLock } from "@/domains/support";
import { useValidatedForm } from "@/shared/validation";

/** Blocage annoncé par le serveur (message du contrat), si la liste affichée n'était plus à jour. */
function lockFromServer(status: number, error: string | null): TicketLock | null {
  const found = (Object.keys(TICKET_LOCK_MESSAGES) as TicketLock[]).find((k) => TICKET_LOCK_MESSAGES[k] === error);
  return found ?? (status === 422 ? "PLEIN" : null);
}

export function useTicketReply(onSent: (ticket: SupportTicketDTO) => void) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [serverLock, setServerLock] = useState<TicketLock | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const form = useValidatedForm(ticketMessageSchema);
  const { setServerErrors } = form;

  const reset = useCallback(() => {
    setText("");
    setError("");
    setServerLock(null);
    setServerErrors(null);
  }, [setServerErrors]);

  const submit = async (ticketId: string, e?: React.FormEvent) => {
    e?.preventDefault();
    setError("");
    await form.submit(
      { text },
      async (data) => {
        setBusy(true);
        try {
          const res = await ticketsApi.reply(ticketId, data.text);
          if (res.ok && res.data?.ticket) {
            setText("");
            onSent(res.data.ticket);
            return;
          }
          const lock = lockFromServer(res.status, res.error);
          if (lock) return setServerLock(lock);
          setServerErrors((res.data as { fieldErrors?: Record<string, string> } | null)?.fieldErrors);
          setError(res.error || "Réponse non envoyée.");
        } finally {
          setBusy(false);
        }
      },
      formRef.current,
    );
  };

  const change = (value: string) => {
    setText(value);
    form.clearError("text");
  };

  return { text, change, busy, error, serverLock, fieldError: form.errors.text, formRef, submit, reset };
}

export type TicketReplyState = ReturnType<typeof useTicketReply>;
