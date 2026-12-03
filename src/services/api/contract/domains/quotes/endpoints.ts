/** Contrat API, domaine a : spécification des routes (méthode, chemin, accès, erreurs). */
import type { EndpointSpec } from "../../endpoints";
import { amountFCFA, code, email } from "@/shared/validation";
import type {
  AiChatResponseDTO,
  InvoiceDocumentDTO,
  PartnerDTO,
  PartnerPayoutDTO,
  PartnerProjectDTO,
  PartnerPublicCardDTO,
  PartnerStatsDTO,
  QuoteDTO,
  SupportTicketDTO,
} from "./dtos";
import {
  type AiChatInput,
  type CvSubmissionInput,
  type DocumentArchiveInput,
  type EmailSendInput,
  type InvoiceGenerateInput,
  type PartnerApplyInput,
  type PartnerPayoutRequestInput,
  type ProReceiptInput,
  type QuoteDecisionInput,
  type QuoteProposalInput,
  type QuoteSubmitInput,
  type TicketCreateInput,
  type WhatsAppTemplateInput,
  partnerVerifySchema,
  quoteSubmitSchema,
  ticketCreateSchema,
  ticketMessageSchema,
} from "./schemas";

const OWNER = "a-devis-contact-communaute-partenaires-documents-ia" as const;
const E401 = { status: 401, when: "Pas de session valide" };
const E403_ROLE = { status: 403, when: "Rôle insuffisant ou jeton « Voir comme » (écriture)" };
const E400 = { status: 400, when: "Requête invalide : `{ error, fieldErrors }` (un message par champ)" };

/* ================================================================== */
/* Endpoints                                                            */
/* ================================================================== */

const spec = (e: Omit<EndpointSpec, "status" | "owner">): EndpointSpec => ({ ...e, status: "done", owner: OWNER });

const QUOTE_RULES =
  "pole ∈ POLE ; serviceTitle 2–150 ; projectType ≤ 80 ; description 10–3000 (texte brut, HTML refusé) ; options ≤ 12 × 60 ; " +
  "budgetFCFA entier 0–500 000 000 ; timeframe ≤ 60 ; region 2–60 ; userName lettres 2–80 ; userPhone sénégalais (→ « +221 XX XXX XX XX ») ; " +
  "userEmail facultatif ; referrerCode [A-Z0-9-] 5–30 facultatif. Champs courts : HTML et séquences SQL refusés.";

export const QUOTES_ENDPOINTS: EndpointSpec[] = [
  /* ---------------- Devis ---------------- */
  spec({
    id: "quotes.submit",
    method: "POST",
    path: "/api/quotes/submit",
    auth: "user",
    request: `QuoteSubmitInput { pole, serviceTitle, projectType?, description, options?, budgetFCFA?, timeframe?, region, userName, userPhone, userEmail?, referrerCode? }. Règles (quoteSubmitSchema) : ${QUOTE_RULES}`,
    response:
      "201 { quoteId: string, quote: QuoteDTO } — 200 { quoteId, quote, duplicate: true } si la même demande (même compte, intitulé et description) a déjà été reçue il y a moins de 10 min (envoi idempotent).",
    errors: [E400, E401, E403_ROLE],
    notes:
      "Le serveur génère l'identifiant (DEV-AAAA-NNNN), fixe status EN_ATTENTE et createdAt ; il ignore userId/status/id envoyés. " +
      "Non-admin : le devis appartient TOUJOURS au compte de la session (userName/userPhone par défaut = ceux du compte). " +
      "Admin : création pour le compte d'un client — rattaché à l'utilisateur dont le téléphone correspond, sinon à un contact externe « ext-<9 chiffres> ». " +
      "Parrainage : referrerCode conservé (avec referrerName) seulement si c'est le matricule d'un ambassadeur VALIDE et qu'il ne s'agit pas d'auto-parrainage ; sinon ignoré sans erreur (réponse `referrerAccepted: false`).",
  }),
  spec({
    id: "quotes.list",
    method: "GET",
    path: "/api/quotes",
    auth: "user",
    request: "Query facultative : status ∈ EN_ATTENTE | EN_ETUDE | PROPOSITION_ENVOYEE | VALIDE | REFUSE",
    response: "{ quotes: QuoteDTO[], count: number } triés du plus récent au plus ancien",
    errors: [E401],
    notes: "Client / pro / partenaire… : uniquement SES devis (userId = session). Admin : tous les devis.",
  }),
  spec({
    id: "quotes.listAll",
    method: "GET",
    path: "/api/db/quotes",
    auth: ["ADMIN"],
    response: "{ quotes: QuoteDTO[], count: number }",
    errors: [E401, E403_ROLE],
    notes: "Lecture admin de tous les devis (tableau de bord admin).",
  }),
  spec({
    id: "quotes.proposal",
    method: "PUT",
    path: "/api/quotes/:id/proposal",
    auth: ["ADMIN"],
    request:
      "QuoteProposalInput { proposalAmountFCFA: entier 1–1 000 000 000, items?: { description 2–200, quantity 1–100 000, unitPriceFCFA, totalFCFA }[] (≤ 50), adminNotes? ≤ 3000, validUntil? (date ISO), assignedExpertName? ≤ 80, assignedExpertPhone? ≤ 30 }",
    response: "{ quote: QuoteDTO } — status PROPOSITION_ENVOYEE, clientDecision PENDING, publishedAt = maintenant",
    errors: [
      E400,
      E401,
      E403_ROLE,
      { status: 404, when: "Devis introuvable" },
      { status: 409, when: "Devis déjà accepté par le client (VALIDE) : proposition figée" },
    ],
    notes:
      "Re-publication possible tant que le client n'a pas accepté (y compris après un refus : nouvelle proposition). Journalisé (auditLog).",
  }),
  spec({
    id: "quotes.decision",
    method: "PUT",
    path: "/api/quotes/:id/decision",
    auth: "user",
    request: "QuoteDecisionInput { decision: ACCEPTE | REFUSE (ACCEPTED | REJECTED acceptés), notes? ≤ 1000 }",
    response:
      "{ quote: QuoteDTO } — ACCEPTE → status VALIDE, clientDecision ACCEPTED ; REFUSE → status REFUSE, clientDecision REJECTED ; decidedAt",
    errors: [
      E400,
      E401,
      {
        status: 403,
        when: "Devis d'un autre compte (seul le propriétaire — ou l'admin pour le compte du client — décide) ; jeton « Voir comme »",
      },
      { status: 404, when: "Devis introuvable" },
      {
        status: 409,
        when: "Aucune proposition en attente (pas encore chiffré, ou décision déjà enregistrée) ou proposition expirée (validUntil dépassé)",
      },
    ],
  }),
  spec({
    id: "quotes.delete",
    method: "DELETE",
    path: "/api/quotes/:id",
    auth: "user",
    response: "{ deleted: string }",
    errors: [
      E401,
      { status: 403, when: "Devis d'un autre compte ; jeton « Voir comme »" },
      { status: 404, when: "Devis introuvable" },
      {
        status: 409,
        when: "Propriétaire non admin : seule une demande EN_ATTENTE (pas encore étudiée) peut être annulée",
      },
    ],
    notes: "Admin : suppression de tout devis (journalisée). Client : annulation de sa propre demande non traitée.",
  }),

  /* ---------------- Support / contact ---------------- */
  spec({
    id: "tickets.list",
    method: "GET",
    path: "/api/tickets",
    auth: "user",
    response: "{ tickets: SupportTicketDTO[], count }",
    errors: [E401],
    notes: "Utilisateur : SES tickets ; admin : tous.",
  }),
  spec({
    id: "tickets.create",
    method: "POST",
    path: "/api/tickets",
    auth: "user",
    request:
      "TicketCreateInput { subject 2–150, description 10–3000, category? ≤ 60, priority? ∈ Basse|Moyenne|Haute|Urgente } (ticketCreateSchema)",
    response: "201 { ticket: SupportTicketDTO } — status OUVERT ; le premier message = description",
    errors: [E400, E401, E403_ROLE],
    notes:
      "Le ticket appartient au compte de la session (userId/userName envoyés ignorés). pole déduit de category si c'est un pôle, sinon SOLUTIONS_NUMERIQUES.",
  }),
  spec({
    id: "tickets.reply",
    method: "POST",
    path: "/api/tickets/:id/messages",
    auth: "user",
    request: "{ text: 2–3000 } (ticketMessageSchema)",
    response: "{ ticket: SupportTicketDTO }",
    errors: [
      E400,
      E401,
      { status: 403, when: "Ticket d'un autre compte ; lecture seule" },
      { status: 404, when: "Ticket introuvable" },
      { status: 409, when: "Ticket résolu (le rouvrir via le statut)" },
    ],
    notes: "Propriétaire ou admin. Réponse de l'admin → ticket EN_COURS.",
  }),
  spec({
    id: "tickets.status",
    method: "PUT",
    path: "/api/tickets/:id/status",
    auth: ["ADMIN"],
    request: "{ status: OUVERT | EN_COURS | RESOLU }",
    response: "{ ticket: SupportTicketDTO }",
    errors: [E400, E401, E403_ROLE, { status: 404, when: "Ticket introuvable" }],
  }),

  /* ---------------- Communauté / partenaires ---------------- */
  spec({
    id: "community.cvSubmission",
    method: "POST",
    path: "/api/community/cv-submission",
    auth: "public",
    request:
      "CvSubmissionInput { fullName lettres 2–80, email (obligatoire), phone sénégalais, speciality ≤ 80, experienceLevel ≤ 60, linkedinUrl? https://…linkedin.com/…, bioSkills? ≤ 2000, cvUrl? (renvoyé par POST /api/upload), cvFileName? ≤ 160 }",
    response:
      "201 { submissionId } — 200 { submissionId, updated: true } si un profil existe déjà avec ce même e-mail (mise à jour)",
    errors: [E400],
    notes: "Vivier de talents (lecture admin). Ouvert aux visiteurs ; userId rattaché si une session est présente.",
  }),
  spec({
    id: "partners.apply",
    method: "POST",
    path: "/api/partners/apply",
    auth: "public",
    request:
      "PartnerApplyInput { name lettres 2–80, email, phone sénégalais, company? ≤ 120, city ≤ 60, domain ≤ 60, motivation? ≤ 2000 }",
    response: "201 { partnerId } — fiche partenaire EN_ATTENTE (validée par l'admin)",
    errors: [
      E400,
      {
        status: 409,
        when: "Une candidature EN_ATTENTE ou un partenariat VALIDE existe déjà pour ce téléphone ou cet e-mail",
      },
    ],
    notes:
      "Pas de rôle PARTENAIRE : un partenaire est un compte (CLIENT en général) relié à une fiche partenaire (userId) — rattachée à la session si présente.",
  }),
  spec({
    id: "partners.me",
    method: "GET",
    path: "/api/partners/me",
    auth: "user",
    response: "{ partner: PartnerDTO }",
    errors: [E401, { status: 404, when: "Aucune fiche partenaire liée à ce compte" }],
  }),
  spec({
    id: "partners.projects",
    method: "GET",
    path: "/api/partners/projects",
    auth: "user",
    request: "Admin uniquement : ?partnerId= pour filtrer",
    response: "{ projects: PartnerProjectDTO[] }",
    errors: [E401, { status: 404, when: "Aucune fiche partenaire liée à ce compte" }],
    notes: "Cloisonnement : le partenaire ne voit QUE les projets de sa fiche ; admin : tous (ou ceux de partnerId).",
  }),
  spec({
    id: "partners.stats",
    method: "GET",
    path: "/api/partners/stats",
    auth: "user",
    request: "Admin : ?partnerId= obligatoire",
    response: "{ stats: PartnerStatsDTO }",
    errors: [E401, { status: 400, when: "Admin sans partnerId" }, { status: 404, when: "Aucune fiche partenaire" }],
    notes:
      "Commission acquise quand le projet est PAYE (client a payé) ; LIVRE = en attente ; EN_COURS = prévisionnel. availableFCFA = acquis − (versé + demandé).",
  }),
  spec({
    id: "partners.payouts",
    method: "GET",
    path: "/api/partners/payouts",
    auth: "user",
    response: "{ payouts: PartnerPayoutDTO[] }",
    errors: [E401, { status: 404, when: "Aucune fiche partenaire" }],
    notes: "Partenaire : ses retraits ; admin : tous.",
  }),
  spec({
    id: "partners.requestPayout",
    method: "POST",
    path: "/api/partners/payouts/request",
    auth: "user",
    request:
      "PartnerPayoutRequestInput { amountFCFA entier 5 000–50 000 000, method ∈ WAVE | ORANGE_MONEY | VIREMENT, phone sénégalais }",
    response: "201 { payout: PartnerPayoutDTO } — EN_ATTENTE (versement effectué par l'admin, jamais simulé « payé »)",
    errors: [
      E400,
      E401,
      { status: 403, when: "Fiche partenaire non validée ; lecture seule" },
      { status: 404, when: "Aucune fiche partenaire" },
      { status: 409, when: "Montant supérieur au disponible, ou une demande est déjà EN_ATTENTE" },
    ],
  }),
  spec({
    id: "partners.verify",
    method: "GET",
    path: "/api/partners/verify/:partnerId",
    auth: "public",
    request: "partnerVerifySchema : partnerId = PART-[A-Z0-9-]{3,20} (majuscules)",
    response:
      "{ partner: PartnerPublicCardDTO } — fiche publique (jamais de téléphone ni d'e-mail) ; active = statut VALIDE",
    errors: [{ status: 404, when: "Numéro inconnu, invalide, partenaire en attente ou refusé" }],
    notes:
      "Ouverte par le QR code du badge partenaire (/ecosysteme?partenaire=<ID>, ancien format /?tab=ecosystem&partenaire=<ID> accepté). SUSPENDU → active=false (carte non valable).",
  }),
  spec({
    id: "partners.list",
    method: "GET",
    path: "/api/partners",
    auth: ["ADMIN"],
    response: "{ partners: PartnerDTO[] }",
    errors: [E401, E403_ROLE],
  }),
  spec({
    id: "partners.status",
    method: "PUT",
    path: "/api/partners/:id/status",
    auth: ["ADMIN"],
    request: "{ status: EN_ATTENTE | VALIDE | REFUSE | SUSPENDU } (VALIDE enregistre validatedAt la première fois)",
    response: "{ partner: PartnerDTO }",
    errors: [E400, E401, E403_ROLE, { status: 404, when: "Fiche introuvable" }],
  }),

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
