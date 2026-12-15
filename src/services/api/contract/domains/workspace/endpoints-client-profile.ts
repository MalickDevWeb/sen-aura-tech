/** Contrat API : routes de l'espace client et de la fiche prestataire. */
import type { EndpointSpec } from "../../endpoints";
import { D } from "./schemas";
import { E401, E403_PRO, E403_RO, clientRead } from "./endpoint-common";

export const CLIENT_PRO_PROFILE_ENDPOINTS: EndpointSpec[] = [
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
      "proProfileSchema (création) / proProfileUpdateSchema (fiche existante) : fullName texte 2–120 ; category texte 2–80 issu des catégories actives ; " +
      "region texte 2–60 ; phone numéro sénégalais 9 chiffres (70/71/75/76/77/78/33, +221 facultatif, rendu « +221 XX XXX XX XX ») ; " +
      "avatar URL de média téléversé (https://, /…, data: ou blob:) ; hourlyRateFCFA facultatif, entier 500–1 000 000 ; " +
      "serviceOffers ≤ 10 hors archive, avec tarif HOURLY/FIXED/FROM/QUOTE, 5 photos et 1 vidéo maximum par offre ; " +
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
];
