/**
 * Contrat API — domaine a. Devis, contact (tickets), communauté, partenaires, documents, IA, notifications.
 * Fichier propre à ce domaine : chaque route spécifiée ici remplace automatiquement l'entrée « todo »
 * correspondante (même méthode + chemin) dans contract/endpoints.ts.
 *
 * Les schémas zod ci-dessous sont LA règle de validation : utilisés par les formulaires ET par le faux serveur
 * (400 `{ success:false, error, fieldErrors }`). Le backend Rust applique les mêmes règles (requêtes SQL paramétrées).
 */
// Point d'entrée : schémas, DTO et routes rangés dans ./quotes/
export type {
  QuoteSubmitInput,
  QuoteProposalInput,
  QuoteDecisionInput,
  TicketCreateInput,
  CvSubmissionInput,
  PartnerApplyInput,
  PartnerPayoutRequestInput,
  InvoiceGenerateInput,
  DocumentArchiveInput,
  EmailSendInput,
  WhatsAppTemplateInput,
  ProReceiptInput,
  AiChatInput,
} from "./quotes/schemas";
export {
  POLE_VALUES,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  PAYOUT_METHODS,
  PARTNER_STATUSES,
  PARTNER_LINK_PARAM,
  partnerVerifyPath,
  DOCUMENT_TYPES,
  WHATSAPP_TEMPLATES,
  PRO_ROLES,
  quoteProjectSchema,
  quoteDetailsSchema,
  quoteContactSchema,
  quoteSubmitSchema,
  quoteProposalSchema,
  quoteDecisionSchema,
  ticketCreateSchema,
  ticketMessageSchema,
  ticketStatusSchema,
  cvSubmissionSchema,
  partnerApplySchema,
  partnerPayoutRequestSchema,
  partnerStatusSchema,
  partnerVerifySchema,
  invoiceGenerateSchema,
  documentArchiveSchema,
  emailSendSchema,
  whatsappTemplateSchema,
  proReceiptSchema,
  aiChatSchema,
} from "./quotes/schemas";
export type {
  QuoteDTO,
  SupportTicketDTO,
  PartnerDTO,
  PartnerPublicCardDTO,
  PartnerProjectDTO,
  PartnerPayoutDTO,
  PartnerStatsDTO,
  InvoiceDocumentDTO,
  AiChatResponseDTO,
} from "./quotes/dtos";
export { QUOTES_ENDPOINTS } from "./quotes/endpoints";
