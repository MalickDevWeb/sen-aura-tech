/** Support (admin) : ticket ouvert, réponse de l'équipe (ticketMessageSchema) et changement de statut (ticketStatusSchema). */
import type React from "react";
import { useRef, useState } from "react";
import { ticketsApi } from "@/services/api/endpoints/tickets";
import { ticketMessageSchema, ticketStatusSchema } from "@/services/api/contract/domains/quotes";
import { useValidatedForm, validate } from "@/shared/validation";
import { STATUS_LABELS } from "./columns";

export function useTicketDetail(replace: (ticket: any) => void) {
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

  return {
    detail,
    setDetail,
    reply,
    setReply,
    busy,
    actionError,
    actionOk,
    replyRef,
    form,
    sendReply,
    changeStatus,
  };
}
