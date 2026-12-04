/**
 * Mappeurs des services de la plateforme : configuration du site et santé du service, notifications sortantes,
 * documents officiels (factures), téléversements, assistant IA, communauté.
 * Contrat : contract/types.ts (UploadResultDTO) et contract/domains/quotes.ts (factures, assistant IA).
 */
import type { UploadResultDTO } from "../contract/types";
import { POLE_VALUES, type AiChatResponseDTO, type InvoiceDocumentDTO } from "../contract/domains/quotes";
import { f, isRecord, mapper, shape } from "./core";

/* ---------------- Configuration du site ---------------- */

const siteConfigEnvelope = shape({ config: f.passthrough<unknown>() });

/**
 * GET /api/config. Les réglages du site sont un objet JSON libre (aucune forme fixe dans le contrat :
 * c'est config/system-config.ts qui le complète avec ses valeurs par défaut) → transmis tel quel.
 * `config: null` (rien en base) ou une valeur qui n'est pas un objet → null : le frontend garde ses valeurs par défaut.
 */
export function toSiteConfigResponse<T>(raw: unknown): { config: T | null } {
  const { config } = siteConfigEnvelope(raw);
  return { config: isRecord(config) ? (config as T) : null };
}

export const toConfigSaved = shape({ updatedAt: f.date() });

export const toHealth = shape({
  service: f.str(),
  databaseConfigured: f.bool(),
  readDatabase: f.bool(),
  outboxLagSeconds: f.num(),
  timestamp: f.date(),
});

/* ---------------- Notifications sortantes ---------------- */

/** E-mail / WhatsApp : message mis en file d'attente (`queued` illisible → false : rien n'est affiché comme envoyé). */
export const toMessageQueued = shape({ messageId: f.str(), queued: f.bool(), message: f.optStr() });
export const toProReceipt = shape({ queued: f.bool(), duplicate: f.optBool() });

/* ---------------- Documents officiels ---------------- */

/** Jamais de faux « payée » : un statut de facture illisible reste EN_ATTENTE. */
const INVOICE_PAYMENT_STATUSES: readonly InvoiceDocumentDTO["paymentStatus"][] = ["PAYEE", "EN_ATTENTE", "ANNULEE"];

const toInvoiceSeller = mapper<InvoiceDocumentDTO["sellerInfo"]>({
  companyName: f.str(),
  tagline: f.str(),
  address: f.str(),
  phone: f.str(),
  email: f.str(),
  website: f.str(),
  ninea: f.str(),
  rccm: f.str(),
});

const toInvoiceClient = mapper<InvoiceDocumentDTO["clientInfo"]>({
  name: f.str(),
  phone: f.str(),
  email: f.optStr(),
  address: f.optStr(),
});

const toInvoiceLine = mapper<InvoiceDocumentDTO["items"][number]>({
  description: f.str(),
  quantity: f.optNum(),
  unitPriceFCFA: f.optNum(),
  totalFCFA: f.num(),
});

export const toInvoiceDocument = mapper<InvoiceDocumentDTO>({
  invoiceNumber: f.str(),
  transactionRef: f.str(),
  issueDate: f.date(),
  paymentStatus: f.oneOf(INVOICE_PAYMENT_STATUSES, "EN_ATTENTE"),
  documentType: f.optStr(),
  sellerInfo: f.obj(toInvoiceSeller),
  clientInfo: f.obj(toInvoiceClient),
  items: f.list(toInvoiceLine),
  subtotalFCFA: f.num(),
  vatRate: f.num(),
  vatFCFA: f.num(),
  totalFCFA: f.num(),
  totalEUR: f.num(),
  totalUSD: f.num(),
  paymentMethod: f.str(),
  notes: f.optStr(),
  verificationUrl: f.optStr(),
});

/* ---------------- Téléversements ---------------- */

/** Réponse de Cloudinary (envoi direct) ou de POST /api/upload : noms en snake_case ; la forme camelCase est aussi acceptée. */
export const toUploadResult = mapper<UploadResultDTO>({
  secure_url: f.str().from("secureUrl", "url"),
  public_id: f.str().from("publicId"),
  format: f.str(),
  bytes: f.num(),
  original_filename: f.str().from("originalFilename"),
  resource_type: f.str().from("resourceType"),
  persisted: f.optBool(),
});

export const toUploadConfig = shape({ configured: f.bool(), cloudName: f.optStr(), provider: f.optStr() });

/* ---------------- Assistant IA ---------------- */

export const toAiChatResponse = mapper<AiChatResponseDTO>({
  response: f.str(),
  demo: f.optBool(),
  // Pôle inconnu → aucune suggestion (le formulaire de devis n'est pas pré-rempli).
  suggestedPole: f.optOneOf(POLE_VALUES),
  suggestedServiceTitle: f.optStr(),
});

/* ---------------- Communauté ---------------- */

export const toCvSubmitted = shape({ submissionId: f.str(), updated: f.optBool() });
