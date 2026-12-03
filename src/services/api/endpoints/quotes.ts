/**
 * Devis — fonctions typées (contrat : contract/domains/quotes.ts).
 * Client : ses devis ; admin : tous, proposition commerciale ; propriétaire : acceptation / refus.
 */
import type { QuoteDecisionInput, QuoteDTO, QuoteProposalInput, QuoteSubmitInput } from "../contract/domains/quotes";
import { request } from "../transport";

const enc = encodeURIComponent;

export const quotesApi = {
  /** POST /api/quotes/submit — 201 { quoteId, quote } (200 + duplicate si renvoi de la même demande). */
  submit(input: QuoteSubmitInput) {
    return request<{ quoteId: string; quote: QuoteDTO; duplicate?: boolean; referrerAccepted?: boolean }>(
      "POST",
      "/api/quotes/submit",
      { body: input },
    );
  },
  /** GET /api/quotes — client : ses devis ; admin : tous. */
  list(status?: QuoteDTO["status"]) {
    return request<{ quotes: QuoteDTO[]; count: number }>("GET", "/api/quotes", { query: { status } });
  },
  /** GET /api/db/quotes — admin. */
  listAll() {
    return request<{ quotes: QuoteDTO[]; count: number }>("GET", "/api/db/quotes");
  },
  /** PUT /api/quotes/:id/proposal — admin. */
  publishProposal(id: string, proposal: QuoteProposalInput) {
    return request<{ quote: QuoteDTO }>("PUT", `/api/quotes/${enc(id)}/proposal`, { body: proposal });
  },
  /** PUT /api/quotes/:id/decision — propriétaire (ou admin pour le compte du client). */
  decide(id: string, decision: QuoteDecisionInput["decision"], notes?: string) {
    return request<{ quote: QuoteDTO }>("PUT", `/api/quotes/${enc(id)}/decision`, { body: { decision, notes } });
  },
  /** DELETE /api/quotes/:id — admin, ou propriétaire tant que la demande est EN_ATTENTE. */
  remove(id: string) {
    return request<{ deleted: string }>("DELETE", `/api/quotes/${enc(id)}`);
  },
};
