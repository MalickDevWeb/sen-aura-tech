/** Documents officiels : factures générées par le serveur, archivage des PDF (contrat : contract/domains/quotes.ts). */
import type { DocumentArchiveInput, InvoiceDocumentDTO, InvoiceGenerateInput } from "../contract/domains/quotes";
import { request } from "../transport";

export const documentsApi = {
  /** POST /api/invoices/generate — numéro et totaux calculés par le serveur. */
  generateInvoice(input: InvoiceGenerateInput) {
    return request<{ invoice: InvoiceDocumentDTO }>("POST", "/api/invoices/generate", { body: input });
  },
  /** POST /api/documents/archive — référence d'un PDF déjà téléversé (étape facultative). */
  archive(input: DocumentArchiveInput) {
    return request<{ archiveId: string }>("POST", "/api/documents/archive", { body: input });
  },
};
