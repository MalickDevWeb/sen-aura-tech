/**
 * Contrat API — Devis, routes nouvelles du backend Rust (`/api/v1/devis/...`).
 * Référence : api/contracts/v1/devis.yaml (ids `nouveau.devis.admin.etude` et `nouveau.devis.admin.annuler`).
 *
 * L'administration signale qu'elle étudie une demande (EN_ATTENTE → EN_ETUDE, règle checkQuoteReview de @/domains/devis) :
 * le client voit « En étude » et ne peut plus annuler sa demande.
 */
import type { EndpointSpec } from "../endpoints";

export const DEVIS_V1_ENDPOINTS: EndpointSpec[] = [
  {
    id: "nouveau.devis.admin.etude",
    method: "POST",
    path: "/api/v1/devis/admin/devis/:id/etude",
    auth: ["ADMIN"],
    request: "Aucun corps (numéro du devis DEV-AAAA-NNNN dans le chemin)",
    response: "{ quote: QuoteDTO } (status EN_ETUDE)",
    errors: [
      { status: 401, when: "Pas de session valide" },
      { status: 403, when: "Rôle autre qu'ADMIN ou jeton « Voir comme » (écriture)" },
      { status: 404, when: "Devis introuvable" },
      { status: 409, when: "Devis pas EN_ATTENTE (« Seule une demande en attente peut être mise à l'étude. »)" },
    ],
    notes:
      "Admin → Devis & projets : action « Mettre en étude » (devis EN_ATTENTE seulement). Le client ne peut plus annuler sa " +
      "demande (DELETE /api/quotes/:id → 409). Action journalisée QUOTE_IN_REVIEW.",
    status: "done",
    owner: "a-devis-contact-communaute-partenaires-documents-ia",
  },
  {
    id: "nouveau.devis.admin.annuler",
    method: "POST",
    path: "/api/v1/devis/admin/devis/:id/annulation",
    auth: ["ADMIN"],
    request: "cancelReasonSchema { reason: texte 5–1000 (HTML refusé) } ; Idempotency-Key facultatif",
    response: "{ quote: QuoteDTO } (status ANNULE, cancelledAt, cancelReason ; paymentStatus inchangé)",
    errors: [
      { status: 400, when: "Indiquez le motif de l'annulation (5 caractères minimum)." },
      { status: 401, when: "Pas de session valide" },
      { status: 403, when: "Rôle autre qu'ADMIN ou jeton « Voir comme » (écriture)" },
      { status: 404, when: "Devis introuvable" },
      { status: 409, when: "Devis pas VALIDE (« Seul un devis accepté peut être annulé de cette façon. »)" },
    ],
    notes:
      "Arrête un devis accepté sans rien effacer. Paiement attendu annulé (déjà payé : « remboursement requis » côté " +
      "Paiements) ; missions non commencées annulées ; projet partenaire EN_COURS annulé. Déjà ANNULE → même réponse. " +
      "Admin → Devis & projets : action « Annuler ce devis accepté » (motif obligatoire). Audit QUOTE_CANCELLED.",
    status: "done",
    owner: "a-devis-contact-communaute-partenaires-documents-ia",
  },
];
