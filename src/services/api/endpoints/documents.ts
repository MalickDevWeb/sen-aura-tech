/**
 * Documents officiels : factures générées par le serveur, archivage des PDF (contrat : contract/domains/quotes.ts),
 * mes documents, détail et vérification d'une facture (routes v1 : contract/domains/documents.ts).
 * Réponses passées par ../mappers/platform.ts.
 */
import type { DocumentArchiveInput, InvoiceGenerateInput } from "../contract/domains/quotes";
import type { InvoiceCancelInput, MyDocumentType } from "../contract/domains/documents";
import { request } from "../transport";
import { f, mapped, shape } from "../mappers/core";
import { toInvoiceDocument } from "../mappers/platform";
import { toInvoiceVerification, toMyDocument } from "../mappers/documents";

const enc = encodeURIComponent;
const oneInvoice = shape({ invoice: f.obj(toInvoiceDocument) });

export const documentsApi = {
  /** POST /api/invoices/generate — numéro et totaux calculés par le serveur. */
  generateInvoice(input: InvoiceGenerateInput) {
    return mapped(request("POST", "/api/invoices/generate", { body: input }), oneInvoice);
  },
  /** POST /api/documents/archive — référence d'un PDF déjà téléversé (étape facultative). */
  archive(input: DocumentArchiveInput) {
    return mapped(request("POST", "/api/documents/archive", { body: input }), shape({ archiveId: f.str() }));
  },
  /** GET /api/v1/documents/documents — factures, PDF archivés et certificats du compte (admin : tous). */
  mine(type?: MyDocumentType) {
    return mapped(
      request("GET", "/api/v1/documents/documents", { query: type ? { type } : undefined }),
      shape({ count: f.num(), documents: f.list(toMyDocument) }),
    );
  },
  /** GET /api/v1/documents/factures/:numero — facture enregistrée (propriétaire ou admin). */
  invoice(invoiceNumber: string) {
    return mapped(request("GET", `/api/v1/documents/factures/${enc(invoiceNumber)}`), oneInvoice);
  },
  /** POST /api/v1/documents/factures/:numero/annulation — ADMIN : facture jamais payée émise par erreur (motif). */
  cancelInvoice(invoiceNumber: string, body: InvoiceCancelInput) {
    return mapped(request("POST", `/api/v1/documents/factures/${enc(invoiceNumber)}/annulation`, { body }), oneInvoice);
  },
  /** GET /api/v1/documents/factures/:numero/verification — public (QR code imprimé sur la facture). */
  verifyInvoice(invoiceNumber: string) {
    return mapped(
      request("GET", `/api/v1/documents/factures/${enc(invoiceNumber)}/verification`),
      shape({ verification: f.obj(toInvoiceVerification) }),
    );
  },
};
