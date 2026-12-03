/** Contrat API, domaine a (devis, tickets, communauté, partenaires, documents, IA) : schémas zod = règles de validation communes aux formulaires et au serveur. */
import type { PoleType } from "../../types";
import {
  amountFCFA,
  code,
  email,
  intRange,
  longText,
  oneOf,
  personName,
  phoneSN,
  shortText,
  tagList,
  z,
} from "@/shared/validation";

/* ================================================================== */
/* Valeurs fermées                                                      */
/* ================================================================== */

export const POLE_VALUES = [
  "SOLUTIONS_NUMERIQUES",
  "INFRASTRUCTURES_TECHNIQUES",
  "CONSEIL",
  "ACADEMY",
  "MARKETPLACE",
  "BOUTIQUE",
] as const satisfies readonly PoleType[];
export const TICKET_PRIORITIES = ["Basse", "Moyenne", "Haute", "Urgente"] as const;
export const TICKET_STATUSES = ["OUVERT", "EN_COURS", "RESOLU"] as const;
export const PAYOUT_METHODS = ["WAVE", "ORANGE_MONEY", "VIREMENT"] as const;
export const PARTNER_STATUSES = ["EN_ATTENTE", "VALIDE", "REFUSE", "SUSPENDU"] as const;

/** Lien public de vérification d'un partenaire (celui de son QR code) : /ecosysteme?partenaire=<ID>. */
export const PARTNER_LINK_PARAM = "partenaire";
export const partnerVerifyPath = (partnerId: string) =>
  `/ecosysteme?${PARTNER_LINK_PARAM}=${encodeURIComponent(partnerId)}`;
export const DOCUMENT_TYPES = ["certificate", "invoice", "quote"] as const;
export const WHATSAPP_TEMPLATES = [
  "WELCOME_ACTIVATION_PRO",
  "ACCOUNT_PENDING",
  "QUOTE_PROPOSAL_READY",
  "INVOICE_PAYMENT_REMINDER",
] as const;
export const PRO_ROLES = ["PROFESSIONAL", "FORMATEUR", "VENDEUR"] as const;

/** "" / null → undefined (champs facultatifs envoyés vides par les formulaires). */
const emptyToUndef = (v: unknown) => (v === "" || v === null ? undefined : v);
const optional = <T extends z.ZodTypeAny>(schema: T) => z.preprocess(emptyToUndef, schema.optional());

/* ================================================================== */
/* Schémas (formulaires + faux serveur + backend)                       */
/* ================================================================== */

/** Étape « Projet » du formulaire de devis. */
export const quoteProjectSchema = z.object({
  pole: oneOf(POLE_VALUES, "Le pôle"),
  serviceTitle: shortText("L'intitulé du projet", { min: 2, max: 150 }),
  projectType: optional(shortText("La nature du projet", { max: 80 })),
  description: longText("La description du besoin", { min: 10, max: 3000 }),
});

/** Étape « Détails ». */
export const quoteDetailsSchema = z.object({
  options: z.preprocess((v) => (v == null ? [] : v), tagList("Les options", { max: 12, itemMax: 60 })),
  budgetFCFA: optional(amountFCFA("Le budget", { min: 0, max: 500_000_000 })),
  timeframe: optional(shortText("L'échéance", { max: 60 })),
  region: shortText("La zone du projet", { max: 60 }),
});

/** Étape « Contact ». */
export const quoteContactSchema = z.object({
  userName: personName("Le nom complet"),
  userPhone: phoneSN("Le téléphone"),
  userEmail: email(),
});

/** POST /api/quotes/submit — corps complet. `referrerCode` = matricule ambassadeur mémorisé (facultatif). */
export const quoteSubmitSchema = quoteProjectSchema
  .merge(quoteDetailsSchema)
  .merge(quoteContactSchema)
  .extend({ referrerCode: optional(code("Le matricule du parrain", { min: 5, max: 30 })) });
export type QuoteSubmitInput = z.input<typeof quoteSubmitSchema>;

const quoteItemSchema = z.object({
  description: shortText("La désignation", { min: 2, max: 200 }),
  quantity: intRange("La quantité", 1, 100_000),
  unitPriceFCFA: amountFCFA("Le prix unitaire", { max: 500_000_000 }),
  totalFCFA: amountFCFA("Le total de la ligne", { max: 1_000_000_000 }),
});

/** PUT /api/quotes/:id/proposal (admin). */
export const quoteProposalSchema = z.object({
  proposalAmountFCFA: amountFCFA("Le montant de la proposition", { min: 1, max: 1_000_000_000 }),
  items: z.preprocess((v) => (v == null ? [] : v), z.array(quoteItemSchema).max(50, "50 lignes maximum.")),
  adminNotes: optional(longText("Les conditions", { min: 0, max: 3000, required: false })),
  validUntil: optional(z.string().refine((v) => !Number.isNaN(Date.parse(v)), "La date de validité n'est pas valide.")),
  assignedExpertName: optional(shortText("Le chef de projet", { max: 80 })),
  assignedExpertPhone: optional(shortText("Le téléphone du chef de projet", { max: 30 })),
});
export type QuoteProposalInput = z.input<typeof quoteProposalSchema>;

/** PUT /api/quotes/:id/decision — accepte aussi ACCEPTED / REJECTED (forme du DTO). */
export const quoteDecisionSchema = z.object({
  decision: z.preprocess(
    (v) => (v === "ACCEPTED" ? "ACCEPTE" : v === "REJECTED" ? "REFUSE" : v),
    oneOf(["ACCEPTE", "REFUSE"] as const, "La décision"),
  ),
  notes: optional(longText("Le commentaire", { min: 0, max: 1000, required: false })),
});
export type QuoteDecisionInput = z.input<typeof quoteDecisionSchema>;

/** POST /api/tickets */
export const ticketCreateSchema = z.object({
  subject: shortText("L'objet", { min: 2, max: 150 }),
  description: longText("Le message", { min: 10, max: 3000 }),
  category: optional(shortText("La catégorie", { max: 60 })),
  priority: optional(oneOf(TICKET_PRIORITIES, "La priorité")),
});
export type TicketCreateInput = z.input<typeof ticketCreateSchema>;

/** POST /api/tickets/:id/messages */
export const ticketMessageSchema = z.object({ text: longText("Le message", { min: 2, max: 3000 }) });

/** PUT /api/tickets/:id/status (admin) */
export const ticketStatusSchema = z.object({ status: oneOf(TICKET_STATUSES, "Le statut") });

/** POST /api/community/cv-submission */
export const cvSubmissionSchema = z.object({
  fullName: personName("Le nom complet"),
  email: email({ required: true }),
  phone: phoneSN("Le téléphone"),
  speciality: shortText("La spécialité", { max: 80 }),
  experienceLevel: shortText("Le niveau d'expérience", { max: 60 }),
  linkedinUrl: optional(
    z
      .string()
      .trim()
      .max(300, "Le lien LinkedIn est trop long.")
      .refine(
        (v) => /^https:\/\/([\w-]+\.)*linkedin\.com\/[^\s<>"']*$/i.test(v),
        "Lien LinkedIn invalide (https://www.linkedin.com/in/…).",
      ),
  ),
  bioSkills: optional(longText("La présentation", { min: 0, max: 2000, required: false })),
  /** URL renvoyée par POST /api/upload (https:// ; le mode démo peut renvoyer blob:). */
  cvUrl: optional(
    z
      .string()
      .max(2048, "Lien du CV trop long.")
      .refine((v) => /^(https:\/\/|blob:)/.test(v), "Lien du CV invalide."),
  ),
  cvFileName: optional(shortText("Le nom du fichier", { min: 1, max: 160 })),
});
export type CvSubmissionInput = z.input<typeof cvSubmissionSchema>;

/** POST /api/partners/apply */
export const partnerApplySchema = z.object({
  name: personName("Le nom complet"),
  email: email({ required: true }),
  phone: phoneSN("Le téléphone"),
  company: optional(shortText("L'entreprise", { max: 120 })),
  city: shortText("La ville", { max: 60 }),
  domain: shortText("Le rôle souhaité", { max: 60 }),
  motivation: optional(longText("La motivation", { min: 0, max: 2000, required: false })),
});
export type PartnerApplyInput = z.input<typeof partnerApplySchema>;

/** POST /api/partners/payouts/request */
export const partnerPayoutRequestSchema = z.object({
  amountFCFA: amountFCFA("Le montant", { min: 5_000, max: 50_000_000 }),
  method: oneOf(PAYOUT_METHODS, "Le moyen de paiement"),
  phone: phoneSN("Le numéro de réception"),
});
export type PartnerPayoutRequestInput = z.input<typeof partnerPayoutRequestSchema>;

/** PUT /api/partners/:id/status (admin) */
export const partnerStatusSchema = z.object({ status: oneOf(PARTNER_STATUSES, "Le statut") });

/** Numéro de partenaire (PART-001, PART-2026-0001…) — saisie publique ou lien du QR code. */
export const partnerVerifySchema = z.object({
  partnerId: z
    .string({ message: "Le numéro de partenaire est obligatoire." })
    .trim()
    .toUpperCase()
    .regex(/^PART-[A-Z0-9-]{3,20}$/, "Numéro de partenaire invalide (ex. PART-001)."),
});

const invoiceLineSchema = z.object({
  description: shortText("La désignation", { min: 2, max: 200 }),
  quantity: optional(intRange("La quantité", 1, 100_000)),
  unitPriceFCFA: optional(amountFCFA("Le prix unitaire", { max: 500_000_000 })),
  totalFCFA: amountFCFA("Le total de la ligne", { max: 1_000_000_000 }),
});

/** POST /api/invoices/generate */
export const invoiceGenerateSchema = z.object({
  clientName: optional(shortText("Le nom du client", { max: 120 })),
  clientPhone: optional(shortText("Le téléphone du client", { max: 30 })),
  clientEmail: email(),
  clientAddress: optional(shortText("L'adresse", { max: 200 })),
  items: z.array(invoiceLineSchema).min(1, "Aucune ligne à facturer.").max(100, "100 lignes maximum."),
  paymentMethod: optional(shortText("Le moyen de paiement", { max: 30 })),
  documentType: optional(shortText("Le type de document", { max: 40 })),
  includeVAT: z.boolean().optional(),
  sourceId: optional(code("La référence liée", { min: 3, max: 40 })),
});
export type InvoiceGenerateInput = z.input<typeof invoiceGenerateSchema>;

/** POST /api/documents/archive */
export const documentArchiveSchema = z.object({
  documentType: oneOf(DOCUMENT_TYPES, "Le type de document"),
  documentId: shortText("La référence du document", { min: 1, max: 80 }),
  url: z
    .string()
    .max(4_000_000)
    .refine((v) => /^(https:\/\/|blob:|data:application\/pdf)/.test(v), "Lien du PDF invalide (https:// attendu)."),
  publicId: optional(shortText("L'identifiant de stockage", { min: 1, max: 200 })),
});
export type DocumentArchiveInput = z.input<typeof documentArchiveSchema>;

/** POST /api/email/send */
export const emailSendSchema = z.object({
  to: email({ required: true }),
  subject: shortText("L'objet", { min: 2, max: 200 }),
  body: longText("Le message", { min: 2, max: 10_000 }),
  invoiceNumber: optional(code("Le numéro de facture", { min: 3, max: 40 })),
});
export type EmailSendInput = z.input<typeof emailSendSchema>;

/** POST /api/whatsapp/send-template (admin) */
export const whatsappTemplateSchema = z.object({
  phone: phoneSN("Le téléphone"),
  templateName: oneOf(WHATSAPP_TEMPLATES, "Le modèle"),
  fullName: optional(shortText("Le nom", { max: 120 })),
  role: optional(shortText("Le rôle", { max: 30 })),
  status: optional(shortText("Le statut", { max: 30 })),
});
export type WhatsAppTemplateInput = z.input<typeof whatsappTemplateSchema>;

/** POST /api/notifications/pro-receipt */
export const proReceiptSchema = z.object({
  phone: phoneSN("Le téléphone"),
  fullName: shortText("Le nom", { max: 120 }),
  email: email(),
  role: oneOf(PRO_ROLES, "Le rôle"),
  status: optional(shortText("Le statut", { max: 30 })),
});
export type ProReceiptInput = z.input<typeof proReceiptSchema>;

/** POST /api/ai/chat — message (document texte éventuellement joint, 25 000 caractères max). */
export const aiChatSchema = z.object({
  message: longText("Votre question", { min: 2, max: 25_000 }),
});
export type AiChatInput = z.input<typeof aiChatSchema>;
