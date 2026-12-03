/**
 * Documents officiels : factures générées par le serveur, archivage des PDF (contrat : contract/domains/quotes.ts).
 * Réponses passées par ../mappers/platform.ts.
 */
import type { DocumentArchiveInput, InvoiceGenerateInput } from "../contract/domains/quotes";
import { request } from "../transport";
import { f, mapped, shape } from "../mappers/core";
import { toInvoiceDocument } from "../mappers/platform";

export const documentsApi = {
  /** POST /api/invoices/generate — numéro et totaux calculés par le serveur. */
  generateInvoice(input: InvoiceGenerateInput) {
    return mapped(
      request("POST", "/api/invoices/generate", { body: input }),
      shape({ invoice: f.obj(toInvoiceDocument) }),
    );
  },
  /** POST /api/documents/archive — référence d'un PDF déjà téléversé (étape facultative). */
  archive(input: DocumentArchiveInput) {
    return mapped(request("POST", "/api/documents/archive", { body: input }), shape({ archiveId: f.str() }));
  },
};
