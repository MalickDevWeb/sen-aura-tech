/** Contrat API, espace prestataire : missions, chiffres, gains, retraits et réservations. */
import type { EndpointSpec } from "../../endpoints";
import { D } from "./schemas";
import { E401, E403_PRO, E403_RO } from "./endpoint-common";

export const PRO_MISSIONS_ENDPOINTS: EndpointSpec[] = [
  /* ---------------- Espace prestataire : missions ---------------- */
  {
    id: "pro.missions.list",
    method: "GET",
    path: "/api/pro/missions",
    auth: ["PROFESSIONAL"],
    response: "{ missions: ProMissionDTO[] }",
    errors: [E401, E403_PRO],
    notes:
      "Missions ouvertes (non assignées, statut DISPONIBLE) de SA spécialité + missions qui lui sont adressées ou assignées (tous statuts). " +
      "Le téléphone du client n'est communiqué qu'au prestataire assigné après acceptation. Admin : toutes les missions.",
    status: "done",
    owner: D,
  },
  {
    id: "pro.missions.accept",
    method: "POST",
    path: "/api/pro/missions/:id/accept",
    auth: ["PROFESSIONAL"],
    request: "Aucun corps requis",
    response: "{ mission: ProMissionDTO } (statut ACCEPTEE, assignée au prestataire)",
    errors: [
      E401,
      E403_PRO,
      { status: 403, when: "Mission adressée à un autre prestataire, ou hors de sa spécialité" },
      { status: 404, when: "Mission introuvable" },
      { status: 409, when: "Mission déjà acceptée (par lui ou un autre), terminée ou annulée" },
    ],
    notes: "Premier arrivé, premier servi : une mission ouverte n'est assignée qu'une fois.",
    status: "done",
    owner: D,
  },
  {
    id: "pro.missions.status",
    method: "PUT",
    path: "/api/pro/missions/:id/status",
    auth: ["PROFESSIONAL"],
    request:
      "proMissionStatusSchema : status ∈ EN_ROUTE | SUR_SITE | TRAVAUX_EN_COURS | TERMINEE ; technicianReport texte ≤ 3000 (HTML refusé) ; " +
      "completionPhoto URL de média téléversé (POST /api/upload, dossier sen_aura_pro_missions)",
    response: "{ mission: ProMissionDTO }",
    errors: [
      { status: 400, when: "Corps invalide selon le schéma : { error, fieldErrors }" },
      E401,
      E403_PRO,
      { status: 403, when: "Mission non assignée à ce prestataire" },
      { status: 404, when: "Mission introuvable" },
      {
        status: 409,
        when: "Étape hors séquence ACCEPTEE → EN_ROUTE → SUR_SITE → TRAVAUX_EN_COURS → TERMINEE, ou mission close",
      },
    ],
    notes:
      "Prestataire assigné uniquement. TERMINEE enregistre completedAt, crédite la rémunération dans ses gains et incrémente completedJobs.",
    status: "done",
    owner: D,
  },

  /* ---------------- Espace prestataire : chiffres, gains, retraits ---------------- */
  {
    id: "pro.stats",
    method: "GET",
    path: "/api/pro/stats",
    auth: ["PROFESSIONAL"],
    response: "{ stats: ProStatsDTO }",
    errors: [E401, E403_PRO],
    notes: "Compteurs du seul prestataire connecté.",
    status: "done",
    owner: D,
  },
  {
    id: "pro.earnings",
    method: "GET",
    path: "/api/pro/earnings",
    auth: ["PROFESSIONAL"],
    response: "{ earnings: ProEarningsDTO, payoutHistory: ProPayoutDTO[] }",
    errors: [E401, E403_PRO],
    notes: "Gains = missions TERMINEE du prestataire ; solde disponible = gains − retraits (hors rejetés).",
    status: "done",
    owner: D,
  },
  {
    id: "pro.payouts.request",
    method: "POST",
    path: "/api/pro/payouts/request",
    auth: ["PROFESSIONAL"],
    request:
      "proPayoutSchema : amountFCFA entier 5 000–5 000 000 ; paymentMethod ∈ WAVE | ORANGE_MONEY | FREE_MONEY ; " +
      "phone numéro sénégalais 9 chiffres (+221 facultatif)",
    response: "201 { payout: ProPayoutDTO (EN_ATTENTE), earnings: ProEarningsDTO }",
    errors: [
      { status: 400, when: "Corps invalide selon le schéma : { error, fieldErrors }" },
      {
        status: 400,
        when: "Montant supérieur au solde disponible : { error, fieldErrors: { amountFCFA }, availableBalanceFCFA }",
      },
      E401,
      E403_PRO,
      E403_RO,
    ],
    notes: "Plafonné au solde disponible calculé par le serveur. Traitement (PAYE / REJETE) par l'admin.",
    status: "done",
    owner: D,
  },
  {
    id: "pro.bookings",
    method: "GET",
    path: "/api/pro/bookings",
    auth: ["PROFESSIONAL"],
    response: "{ bookings: BookingDTO[] }",
    errors: [E401, E403_PRO],
    notes: "Réservations Marketplace adressées à SA fiche (bookings.proId = id de sa fiche prestataire).",
    status: "done",
    owner: D,
  },

  {
    id: "pro.bookings.status",
    method: "PUT",
    path: "/api/pro/bookings/:id/status",
    auth: ["PROFESSIONAL"],
    request: "proBookingStatusSchema : { status ∈ CONFIRMEE | EN_COURS | TERMINEE | ANNULEE }",
    response: "{ booking: MarketplaceBookingDTO }",
    errors: [
      { status: 400, when: "Corps invalide : { error, fieldErrors }" },
      E401,
      E403_PRO,
      { status: 403, when: "Réservation adressée à un autre prestataire" },
      E403_RO,
      { status: 404, when: "Réservation introuvable" },
      {
        status: 409,
        when: "Transition refusée : EN_ATTENTE → CONFIRMEE | ANNULEE ; CONFIRMEE → EN_COURS | ANNULEE ; EN_COURS → TERMINEE",
      },
    ],
    notes:
      "Le pro réservé (bookings.proId = sa fiche) accepte (CONFIRMEE) ou refuse (ANNULEE) une demande EN_ATTENTE reçue via la Marketplace, " +
      'puis en déclare l\'avancement. Lecture des réservations : GET /api/marketplace/bookings (domaine boutique, `as: "PRO"`).',
    status: "done",
    owner: D,
  },
];
