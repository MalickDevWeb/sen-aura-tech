/** Contrat API, domaine a : routes des devis et du support (contact). */
import type { EndpointSpec } from "../../endpoints";
import { E400, E401, E403_ROLE, spec } from "./endpoint-common";

const QUOTE_RULES =
  "pole ∈ POLE ; serviceTitle 2–150 ; projectType ≤ 80 ; description 10–3000 (texte brut, HTML refusé) ; options ≤ 12 × 60 ; " +
  "budgetFCFA entier 0–500 000 000 ; timeframe ≤ 60 ; region 2–60 ; userName lettres 2–80 ; userPhone sénégalais (→ « +221 XX XXX XX XX ») ; " +
  "userEmail facultatif ; referrerCode [A-Z0-9-] 5–30 facultatif. Champs courts : HTML et séquences SQL refusés.";

export const QUOTES_SUPPORT_ENDPOINTS: EndpointSpec[] = [
  /* ---------------- Devis ---------------- */
  spec({
    id: "quotes.submit",
    method: "POST",
    path: "/api/quotes/submit",
    auth: "user",
    request: `QuoteSubmitInput { pole, serviceTitle, projectType?, description, options?, budgetFCFA?, timeframe?, region, userName, userPhone, userEmail?, referrerCode?, partnerCode?, prospectId? }. prospectId : UUID d'un prospect existant, admin uniquement. Règles (quoteSubmitSchema) : ${QUOTE_RULES}`,
    response:
      "201 { quoteId: string, quote: QuoteDTO, referrerAccepted, partnerAccepted? } — 200 { quoteId, quote, duplicate: true } si la même demande (même compte, intitulé et description) a déjà été reçue il y a moins de 10 min (envoi idempotent).",
    errors: [E400, E401, E403_ROLE],
    notes:
      "Le serveur génère l'identifiant (DEV-AAAA-NNNN), fixe status EN_ATTENTE et createdAt ; il ignore userId/status/id envoyés. " +
      "Non-admin : le devis appartient TOUJOURS au compte de la session (userName/userPhone par défaut = ceux du compte). " +
      "Admin : création pour le compte d'un client — rattaché à l'utilisateur dont le téléphone correspond, sinon à un contact externe « ext-<9 chiffres> ». " +
      "Parrainage : referrerCode conservé (avec referrerName) seulement si c'est le matricule d'un ambassadeur VALIDE et qu'il ne s'agit pas d'auto-parrainage ; sinon ignoré sans erreur (réponse `referrerAccepted: false`). " +
      "Partenaire apporteur : partnerCode (PART-…, saisi ou lien ?partenaire= mémorisé) retenu avec partnerName si la fiche est VALIDE, sinon ignoré sans erreur ; `partnerAccepted` absent sans code.",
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
    request: "Admin : { confirmationPin: 4–6 chiffres } ; client : vide",
    response: "{ message } — devis admin placé dans la corbeille, demande client supprimée",
    errors: [
      E401,
      { status: 403, when: "Devis d'un autre compte ; jeton « Voir comme »" },
      { status: 404, when: "Devis introuvable" },
      {
        status: 409,
        when: "Propriétaire non admin : seule une demande EN_ATTENTE (pas encore étudiée) peut être annulée",
      },
      {
        status: 409,
        when: "Devis accepté (VALIDE), annulé (ANNULE) ou réglé",
      },
    ],
    notes:
      "Admin : PIN requis, le devis est placé dans la corbeille. Client : supprime uniquement sa propre demande non traitée. " +
      "Devis accepté, annulé ou réglé : utiliser POST /api/v1/devis/admin/devis/:id/annulation.",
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
];
