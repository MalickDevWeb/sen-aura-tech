/** Contrat API, domaine a : routes des documents, des notifications et de l'IA. */
import type { EndpointSpec } from "../../endpoints";
import { E400, E401, E403_ROLE, spec } from "./endpoint-common";

export const DOCUMENTS_NOTIFICATIONS_AI_ENDPOINTS: EndpointSpec[] = [
  /* ---------------- Documents ---------------- */
  spec({
    id: "documents.invoiceGenerate",
    method: "POST",
    path: "/api/invoices/generate",
    auth: "user",
    request:
      "InvoiceGenerateInput { items: { description 2–200, quantity? 1–100 000, unitPriceFCFA?, totalFCFA }[] (1–100), clientName?, clientPhone?, clientEmail?, clientAddress? ≤ 200, paymentMethod? ≤ 30, documentType? ≤ 40, includeVAT?: boolean (TVA 18 %), sourceId? }",
    response:
      "201 { invoice: InvoiceDocumentDTO } — numéro FAC-AAAA-NNNN, statut EN_ATTENTE, totaux recalculés par le serveur (jamais ceux du navigateur)",
    errors: [E400, E401, E403_ROLE],
    notes:
      "Non-admin : le client du document est TOUJOURS le compte de la session (nom/téléphone imposés ; e-mail/adresse facultatifs). Admin : client libre. Facture enregistrée (vérifiable par son numéro).",
  }),
  spec({
    id: "documents.archive",
    method: "POST",
    path: "/api/documents/archive",
    auth: "user",
    request:
      "DocumentArchiveInput { documentType: certificate | invoice | quote, documentId ≤ 80, url (https:// Cloudinary ; le mode démo accepte blob:/data:), publicId? ≤ 200 }",
    response: "201 { archiveId }",
    errors: [E400, E401, E403_ROLE],
    notes:
      "Référence du PDF archivé (après POST /api/upload). Étape facultative : le frontend ne bloque JAMAIS un téléchargement sur cet appel.",
  }),

  /* ---------------- Notifications ---------------- */
  spec({
    id: "notifications.email",
    method: "POST",
    path: "/api/email/send",
    auth: "user",
    request: "EmailSendInput { to (e-mail), subject 2–200, body 2–10 000 (texte brut), invoiceNumber? }",
    response:
      "202 { messageId, queued: true, message } — e-mail mis en file d'attente (mode démo : boîte d'envoi simulée, aucun envoi réel)",
    errors: [
      E400,
      E401,
      { status: 403, when: "Non-admin : destinataire différent de l'e-mail de son propre compte ; lecture seule" },
      { status: 429, when: "Plus de 10 e-mails en 10 min pour ce compte" },
    ],
  }),
  spec({
    id: "notifications.whatsapp",
    method: "POST",
    path: "/api/whatsapp/send-template",
    auth: ["ADMIN"],
    request:
      "WhatsAppTemplateInput { phone sénégalais, templateName ∈ WELCOME_ACTIVATION_PRO | ACCOUNT_PENDING | QUOTE_PROPOSAL_READY | INVOICE_PAYMENT_REMINDER, fullName?, role?, status? }",
    response: "202 { messageId, queued: true, message }",
    errors: [E400, E401, E403_ROLE],
    notes: "Modèles WhatsApp Business pré-approuvés uniquement (jamais de texte libre).",
  }),
  spec({
    id: "notifications.proReceipt",
    method: "POST",
    path: "/api/notifications/pro-receipt",
    auth: "public",
    request:
      "ProReceiptInput { phone sénégalais, fullName ≤ 120, email?, role ∈ PROFESSIONAL | FORMATEUR | VENDEUR, status? }",
    response:
      "202 { queued: true } — 200 { queued: false, duplicate: true } si un accusé a déjà été envoyé à ce numéro dans l'heure",
    errors: [E400],
    notes:
      "Accusé de réception d'une inscription pro (WhatsApp/e-mail). Limité à 1 par numéro et par heure (anti-abus).",
  }),

  /* ---------------- IA ---------------- */
  spec({
    id: "ai.chat",
    method: "POST",
    path: "/api/ai/chat",
    auth: "public",
    request: "AiChatInput { message: 2–25 000 caractères (question + document texte joint éventuel), HTML refusé }",
    response:
      "AiChatResponseDTO { response: string (Markdown léger : **gras**, puces), demo?: boolean, suggestedPole?, suggestedServiceTitle? }",
    errors: [
      E400,
      { status: 429, when: "Trop de questions (20 / 10 min par session ou IP)" },
      { status: 503, when: "Service d'IA indisponible" },
    ],
    notes:
      "Mode démo : réponses simulées en français, clairement marquées « Mode démo », orientées vers les services et la demande de devis. Le vrai backend appelle le modèle côté serveur (jamais de clé dans le navigateur).",
  }),
];
