/**
 * Mappeurs du contexte documents (routes v1) : mes documents et vérification publique d'une facture.
 * Contrat : contract/domains/documents.ts. La facture complète passe par toInvoiceDocument (./platform).
 */
import {
  MY_DOCUMENT_STATUSES,
  MY_DOCUMENT_TYPES,
  type InvoicePaymentStatus,
  type InvoiceVerificationDTO,
  type MyDocumentDTO,
} from "../contract/domains/documents";
import { f, mapper } from "./core";

export const INVOICE_PAYMENT_STATUSES: readonly InvoicePaymentStatus[] = ["PAYEE", "EN_ATTENTE", "ANNULEE"];

/** Statut de document illisible → A_GENERER : jamais un faux « disponible ». */
export const toMyDocument = mapper<MyDocumentDTO>({
  id: f.str(),
  documentType: f.oneOf(MY_DOCUMENT_TYPES, "invoice").from("type"),
  documentId: f.str().from("number", "numero"),
  url: f.optStr(),
  status: f.oneOf(MY_DOCUMENT_STATUSES, "A_GENERER"),
  createdAt: f.date(),
  label: f.optStr().from("title"),
  totalFCFA: f.optNum(),
  paymentStatus: f.optOneOf(INVOICE_PAYMENT_STATUSES),
  sourceId: f.optStr().from("source", "sourceRef"),
});

/** Vérification publique : `valid` absent ou illisible → false (jamais une fausse facture « authentique »). */
export const toInvoiceVerification = mapper<InvoiceVerificationDTO>({
  valid: f.bool(false),
  invoiceNumber: f.str(),
  issueDate: f.date(),
  paymentStatus: f.oneOf(INVOICE_PAYMENT_STATUSES, "EN_ATTENTE"),
  totalFCFA: f.num(),
  sellerName: f.str(),
  clientName: f.str(),
});
