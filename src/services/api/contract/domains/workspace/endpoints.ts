/** Contrat API, espaces client et prestataire : spécification des routes. */
import type { BookingDTO, QuoteRequestDTO } from "../../types";
import type { EndpointError, EndpointSpec } from "../../endpoints";
import { amountFCFA } from "@/shared/validation";
import {
  CLIENT_TICKET_CATEGORIES,
  type ClientCourseDTO,
  type ClientOrderDTO,
  type ClientStatsDTO,
  type ClientTicketDTO,
  type PortfolioItemDTO,
  type ProEarningsDTO,
  type ProMissionDTO,
  type ProPayoutDTO,
  type ProProfileDTO,
  type ProStatsDTO,
} from "./dtos";
import {
  D,
  portfolioSchema,
  portfolioUpdateSchema,
  proBookingStatusSchema,
  proMissionStatusSchema,
  proPayoutSchema,
} from "./schemas";

const E401: EndpointError = { status: 401, when: "Pas de session valide" };
const E403_RO: EndpointError = { status: 403, when: "Jeton « Voir comme » (lecture seule)" };
const E403_PRO: EndpointError = {
  status: 403,
  when: "Rôle autre que PROFESSIONAL, ou profil Prestataire non validé (« en attente »)",
};

const clientRead = (id: string, path: string, response: string, notes: string): EndpointSpec => ({
  id,
  method: "GET",
  path,
  auth: "user",
  request: "Aucun paramètre (l'utilisateur est celui du jeton)",
  response,
  errors: [E401],
  notes,
  status: "done",
  owner: D,
});

export const WORKSPACE_ENDPOINTS: EndpointSpec[] = [
  /* ---------------- Espace client ---------------- */
  clientRead(
    "client.quotes",
    "/api/client/quotes",
    "{ quotes: QuoteRequestDTO[] } (plus récents d'abord)",
    "Devis dont userId = utilisateur du jeton. La décision sur une proposition passe par PUT /api/quotes/:id/decision (domaine devis).",
  ),
  clientRead(
    "client.orders",
    "/api/client/orders",
    "{ orders: ClientOrderDTO[] } (plus récentes d'abord)",
    "Commandes dont userId = utilisateur du jeton, avec toutes leurs lignes (multi-vendeurs) et le statut logistique.",
  ),
  clientRead(
    "client.bookings",
    "/api/client/bookings",
    "{ bookings: BookingDTO[] } (plus récentes d'abord)",
    "Réservations de techniciens dont clientId = utilisateur du jeton.",
  ),
  clientRead(
    "client.courses",
    "/api/client/courses",
    "{ courses: ClientCourseDTO[] } — fiche formation + { enrollmentId, progressPercent, certificateId?, enrolledAt }",
    "Formations auxquelles l'utilisateur du jeton est inscrit (inscriptions dont userId = lui).",
  ),
  clientRead(
    "client.tickets",
    "/api/client/tickets",
    "{ tickets: ClientTicketDTO[] } (plus récents d'abord)",
    "Tickets de support dont userId = utilisateur du jeton. Création : POST /api/tickets (domaine support), corps validé par " +
      "ticketCreateSchema (contract/domains/quotes.ts) ; l'espace client propose les catégories CLIENT_TICKET_CATEGORIES.",
  ),
  clientRead(
    "client.stats",
    "/api/client/stats",
    "{ stats: ClientStatsDTO }",
    "Compteurs calculés sur les seules données de l'utilisateur du jeton (aucun chiffre inventé).",
  ),

  /* ---------------- Espace prestataire : fiche ---------------- */
  {
    id: "pro.profile.get",
    method: "GET",
    path: "/api/pro/profile",
    auth: ["PROFESSIONAL"],
    response: "{ profile: ProProfileDTO }",
    errors: [E401, { status: 403, when: "Rôle autre que PROFESSIONAL" }],
    notes:
      "Fiche du compte connecté (providers.userId = lui). Sans fiche enregistrée : profil construit depuis le compte et le profil " +
      "Prestataire (`exists: false`). Seule route /api/pro/* ouverte à un prestataire en attente de validation (lecture).",
    status: "done",
    owner: D,
  },
  {
    id: "pro.profile.save",
    method: "POST",
    path: "/api/pro/profile",
    auth: ["PROFESSIONAL"],
    request:
      "proProfileSchema (création) / proProfileUpdateSchema (fiche existante) : fullName texte 2–120 ; category ∈ PRO_CATEGORIES ; " +
      "region texte 2–60 ; phone numéro sénégalais 9 chiffres (70/71/75/76/77/78/33, +221 facultatif, rendu « +221 XX XXX XX XX ») ; " +
      "avatar URL de média téléversé (https://, /…, ou data:/blob: en démo) ; hourlyRateFCFA entier 500–1 000 000 ; " +
      "skills ≤ 20 textes de 1–60 ; bio texte ≤ 5000 ; coverageAreas ≤ 30 textes de 1–60 ; isOnline / available booléen. " +
      "Textes : HTML/scripts, caractères de contrôle et séquences d'injection SQL refusés.",
    response: "{ profile: ProProfileDTO }",
    errors: [
      { status: 400, when: "Corps invalide selon le schéma : { error, fieldErrors: { <champ>: message } }" },
      E401,
      E403_PRO,
      E403_RO,
    ],
    notes:
      "Crée ou met à jour (upsert) la fiche Marketplace du compte connecté. rating, reviewsCount, verified, completedJobs, id et userId " +
      "sont gérés par la plateforme et ignorés s'ils sont envoyés. La fiche publique (GET /api/catalog…) reflète immédiatement les changements.",
    status: "done",
    owner: D,
  },
  {
    id: "pro.profile.update",
    method: "PUT",
    path: "/api/pro/profile",
    auth: ["PROFESSIONAL"],
    request:
      "proProfileUpdateSchema (mêmes règles que POST, tous les champs facultatifs) — ex. { isOnline: false } ou { coverageAreas: [...] }",
    response: "{ profile: ProProfileDTO }",
    errors: [
      { status: 400, when: "Corps invalide : { error, fieldErrors }" },
      E401,
      E403_PRO,
      E403_RO,
      { status: 404, when: "Aucune fiche enregistrée (utiliser POST)" },
    ],
    notes: "Mise à jour partielle (interrupteur de disponibilité, zones…). Mêmes champs ignorés que POST.",
    status: "done",
    owner: D,
  },
  {
    id: "pro.providers.sync",
    method: "POST",
    path: "/api/db/providers/sync",
    auth: ["PROFESSIONAL"],
    request: "{ provider: { id?, ...champs de proProfileSchema } } — mêmes règles que POST /api/pro/profile",
    response: "{ provider: ProProfileDTO }",
    errors: [
      { status: 400, when: "Corps sans `provider` ou champ invalide" },
      E401,
      {
        status: 403,
        when: "provider.id d'une autre fiche que la sienne (sauf admin), rôle, profil en attente, ou lecture seule",
      },
      { status: 404, when: "Admin : fiche provider.id introuvable" },
    ],
    notes:
      "Héritage de l'ancien backend : équivalent à POST /api/pro/profile, restreint à SA fiche. L'admin peut synchroniser une fiche " +
      "existante en donnant provider.id. Le frontend n'en a plus besoin (POST /api/pro/profile suffit).",
    status: "done",
    owner: D,
  },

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

  /* ---------------- Espace prestataire : portfolio ---------------- */
  {
    id: "pro.portfolio.list",
    method: "GET",
    path: "/api/pro/portfolio",
    auth: "user",
    request: "?proId= (facultatif : id de compte ou id de fiche prestataire)",
    response: "{ portfolio: PortfolioItemDTO[] }",
    errors: [
      E401,
      { status: 403, when: "Sans proId : rôle autre que PROFESSIONAL ou profil en attente" },
      { status: 404, when: "proId inconnu" },
    ],
    notes:
      "Sans proId (ou proId = soi) : toutes SES réalisations, masquées comprises. Avec le proId d'un autre prestataire : ses réalisations " +
      "visibles uniquement (l'admin voit aussi les masquées).",
    status: "done",
    owner: D,
  },
  {
    id: "pro.portfolio.create",
    method: "POST",
    path: "/api/pro/portfolio",
    auth: ["PROFESSIONAL"],
    request:
      "portfolioSchema : title texte 3–120 ; location texte 2–120 ; description texte ≤ 2000 ; specialty ≤ 80 ; " +
      "estimatedCostFCFA entier 0–100 000 000 (vide = sur devis) ; executionTime, guaranteePeriod ≤ 60 ; mainMediaUrl requis et " +
      "galleryImages (≤ 3) : URL de médias téléversés via POST /api/upload (dossiers sen_aura_pro_portfolio / sen_aura_pro_gallery) ; " +
      "mainMediaType image | video ; isActive booléen. HTML/scripts et séquences d'injection SQL refusés.",
    response: "201 { portfolio: PortfolioItemDTO }",
    errors: [
      { status: 400, when: "Corps invalide selon le schéma : { error, fieldErrors }" },
      E401,
      E403_PRO,
      E403_RO,
      { status: 409, when: "Limite de 30 réalisations atteinte" },
    ],
    notes: "proId / proName éventuellement envoyés sont ignorés : la réalisation appartient au compte du jeton.",
    status: "done",
    owner: D,
  },
  {
    id: "pro.portfolio.update",
    method: "PUT",
    path: "/api/pro/portfolio/:id",
    auth: ["PROFESSIONAL"],
    request: "portfolioUpdateSchema (mêmes règles, champs facultatifs) — ex. { isActive: false } pour masquer",
    response: "{ portfolio: PortfolioItemDTO }",
    errors: [
      { status: 400, when: "Corps invalide : { error, fieldErrors }" },
      E401,
      E403_PRO,
      { status: 403, when: "Réalisation d'un autre prestataire" },
      E403_RO,
      { status: 404, when: "Réalisation introuvable" },
    ],
    status: "done",
    owner: D,
  },
  {
    id: "pro.portfolio.delete",
    method: "DELETE",
    path: "/api/pro/portfolio/:id",
    auth: ["PROFESSIONAL"],
    response: "{ deletedId }",
    errors: [
      E401,
      E403_PRO,
      { status: 403, when: "Réalisation d'un autre prestataire" },
      E403_RO,
      { status: 404, when: "Réalisation introuvable" },
    ],
    status: "done",
    owner: D,
  },
];

/** Types réexportés pour les fonctions typées et les features (évite les imports croisés). */
export type { BookingDTO, QuoteRequestDTO };
