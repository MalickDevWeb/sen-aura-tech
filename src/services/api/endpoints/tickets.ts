/** Support / contact — tickets (contrat : contract/domains/quotes.ts). Utilisateur : ses tickets ; admin : tous. */
import type { SupportTicketDTO, TicketCreateInput } from "../contract/domains/quotes";
import { request } from "../transport";

const enc = encodeURIComponent;

export const ticketsApi = {
  list() {
    return request<{ tickets: SupportTicketDTO[]; count: number }>("GET", "/api/tickets");
  },
  create(input: TicketCreateInput) {
    return request<{ ticket: SupportTicketDTO }>("POST", "/api/tickets", { body: input });
  },
  reply(id: string, text: string) {
    return request<{ ticket: SupportTicketDTO }>("POST", `/api/tickets/${enc(id)}/messages`, { body: { text } });
  },
  /** Admin. */
  setStatus(id: string, status: SupportTicketDTO["status"]) {
    return request<{ ticket: SupportTicketDTO }>("PUT", `/api/tickets/${enc(id)}/status`, { body: { status } });
  },
};
