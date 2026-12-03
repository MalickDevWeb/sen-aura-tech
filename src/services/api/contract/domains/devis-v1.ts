/**
 * Contrat API — Devis, routes nouvelles du backend Rust (`/api/v1/devis/...`).
 * Référence : api/contracts/v1/devis.yaml (id `nouveau.devis.admin.etude`).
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
];
