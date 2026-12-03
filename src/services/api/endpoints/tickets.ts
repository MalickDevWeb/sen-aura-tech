/**
 * Support / contact — tickets (contrat : contract/domains/quotes.ts). Utilisateur : ses tickets ; admin : tous.
 * Réponses passées par ../mappers/workspace.ts.
 */
import type { SupportTicketDTO, TicketCreateInput } from "../contract/domains/quotes";
import { request } from "../transport";
import { f, mapped, shape } from "../mappers/core";
import { toSupportTicket } from "../mappers/workspace";

const enc = encodeURIComponent;

const oneTicket = shape({ ticket: f.obj(toSupportTicket) });

export const ticketsApi = {
  list() {
    return mapped(request("GET", "/api/tickets"), shape({ tickets: f.list(toSupportTicket), count: f.num() }));
  },
  create(input: TicketCreateInput) {
    return mapped(request("POST", "/api/tickets", { body: input }), oneTicket);
  },
  reply(id: string, text: string) {
    return mapped(request("POST", `/api/tickets/${enc(id)}/messages`, { body: { text } }), oneTicket);
  },
  /** Admin. */
  setStatus(id: string, status: SupportTicketDTO["status"]) {
    return mapped(request("PUT", `/api/tickets/${enc(id)}/status`, { body: { status } }), oneTicket);
  },
};
