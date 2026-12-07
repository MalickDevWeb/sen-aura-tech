/**
 * Devis — fonctions typées (contrat : contract/domains/quotes.ts). Réponses passées par ../mappers/quotes.ts.
 * Client : ses devis ; admin : tous, mise à l'étude, proposition commerciale ; propriétaire : acceptation / refus.
 */
import type { QuoteDecisionInput, QuoteDTO, QuoteProposalInput, QuoteSubmitInput } from "../contract/domains/quotes";
import type { CancelReasonInput } from "../contract/domains/cancel-reason";
import { request } from "../transport";
import { f, mapped, shape } from "../mappers/core";
import { toQuote } from "../mappers/quotes";

const enc = encodeURIComponent;

const oneQuote = shape({ quote: f.obj(toQuote) });
const quoteList = shape({ quotes: f.list(toQuote), count: f.num() });

export const quotesApi = {
  /** POST /api/quotes/submit — 201 { quoteId, quote } (200 + duplicate si renvoi de la même demande). */
  submit(input: QuoteSubmitInput) {
    return mapped(
      request("POST", "/api/quotes/submit", { body: input }),
      shape({
        quoteId: f.str(),
        quote: f.obj(toQuote),
        duplicate: f.optBool(),
        referrerAccepted: f.optBool(),
        /** Absent si aucun code partenaire n'a été envoyé. */
        partnerAccepted: f.optBool(),
      }),
    );
  },
  /** GET /api/quotes — client : ses devis ; admin : tous. */
  list(status?: QuoteDTO["status"]) {
    return mapped(request("GET", "/api/quotes", { query: { status } }), quoteList);
  },
  /** GET /api/db/quotes — admin. */
  listAll() {
    return mapped(request("GET", "/api/db/quotes"), quoteList);
  },
  /** POST /api/v1/devis/admin/devis/:id/etude — admin : EN_ATTENTE → EN_ETUDE (409 sinon). */
  startReview(id: string) {
    return mapped(request("POST", `/api/v1/devis/admin/devis/${enc(id)}/etude`), oneQuote);
  },
  /** PUT /api/quotes/:id/proposal — admin. */
  publishProposal(id: string, proposal: QuoteProposalInput) {
    return mapped(request("PUT", `/api/quotes/${enc(id)}/proposal`, { body: proposal }), oneQuote);
  },
  /** PUT /api/quotes/:id/decision — propriétaire (ou admin pour le compte du client). */
  decide(id: string, decision: QuoteDecisionInput["decision"], notes?: string) {
    return mapped(request("PUT", `/api/quotes/${enc(id)}/decision`, { body: { decision, notes } }), oneQuote);
  },
  /** POST /api/v1/devis/admin/devis/:id/annulation — admin : devis accepté → ANNULE (motif 5–1000 obligatoire). */
  cancel(id: string, input: CancelReasonInput) {
    return mapped(request("POST", `/api/v1/devis/admin/devis/${enc(id)}/annulation`, { body: input }), oneQuote);
  },
  /** DELETE /api/quotes/:id — archivage : admin (devis non accepté), ou propriétaire tant que la demande est EN_ATTENTE. */
  remove(id: string, confirmationPin?: string) {
    return mapped(
      request("DELETE", `/api/quotes/${enc(id)}`, { body: confirmationPin ? { confirmationPin } : {} }),
      shape({ message: f.str() }),
    );
  },
};
