/**
 * Support (admin) : ticket ouvert, réponse de l'équipe (useTicketReply partagé, ticketMessageSchema) et changement de
 * statut (ticketStatusSchema). Ticket anonymisé (demandeur supprimé) : statut figé, réponse impossible.
 */
import { useState } from "react";
import { ticketsApi } from "@/services/api/endpoints/tickets";
import { ticketStatusSchema, type SupportTicketDTO } from "@/services/api/contract/domains/quotes";
import { useTicketReply } from "@/shared/components/support";
import { validate } from "@/shared/validation";
import { STATUS_LABELS } from "./columns";

export function useTicketDetail(replace: (ticket: SupportTicketDTO) => void) {
  const [detail, setDetailState] = useState<SupportTicketDTO | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const [actionOk, setActionOk] = useState("");

  const applyUpdate = (ticket: SupportTicketDTO, message: string) => {
    replace(ticket);
    setDetailState(ticket);
    setActionOk(message);
  };

  const reply = useTicketReply((ticket) => applyUpdate(ticket, "Réponse envoyée au client."));

  const setDetail = (t: SupportTicketDTO | null) => {
    setDetailState(t);
    setActionError("");
    setActionOk("");
    reply.reset();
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
      reply.reset();
      applyUpdate(res.data.ticket, `Ticket passé au statut « ${STATUS_LABELS[next] ?? next} ».`);
    } finally {
      setBusy(false);
    }
  };

  return { detail, setDetail, reply, busy, actionError, actionOk, changeStatus };
}
