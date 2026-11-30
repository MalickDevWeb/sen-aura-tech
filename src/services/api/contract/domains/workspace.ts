/**
 * Contrat API — domaine d. Espace client, espace prestataire.
 * Fichier propre à ce domaine : chaque route spécifiée ici remplace automatiquement l'entrée « todo »
 * correspondante (même méthode + chemin) dans contract/endpoints.ts. Types du domaine : déclarés ici (export).
 *
 * Règles communes :
 * - Espace client (`/api/client/*`) : toute session valide ; le serveur ne renvoie QUE les données de
 *   l'utilisateur du jeton (jamais de filtre côté navigateur, jamais de paramètre `userId` accepté).
 * - Espace prestataire (`/api/pro/*`) : rôle PROFESSIONAL (l'admin passe). Un prestataire dont le profil n'est pas
 *   validé (proStatus EN_ATTENTE / essai expiré / suspendu) reçoit 403 « profil en attente » sur toutes les routes
 *   sauf GET /api/pro/profile. La fiche prestataire est liée au compte (`providers.userId`).
 * - Champs gérés par la plateforme, jamais modifiables par le prestataire : note, nombre d'avis, certification
 *   (`verified`), nombre de missions terminées, identifiants. Ils sont ignorés s'ils sont envoyés.
 */
import type { BookingDTO, CourseDTO, OrderDTO, ProfessionalDTO, QuoteRequestDTO, TicketDTO } from "../types";
import type { EndpointError, EndpointSpec } from "../endpoints";
import { amountFCFA, longText, oneOf, phoneSN, shortText, tagList, z } from "@/shared/validation";

/* ================================================================== */
/* Types du domaine                                                    */
/* ================================================================== */

/** Commande telle que vue par le client (statut logistique en plus du paiement). */
export type ClientOrderDTO = OrderDTO & { status?: "EN_ATTENTE" | "EN_PREPARATION" | "EXPEDIEE" | "LIVREE" | "ANNULEE" };

/** Formation suivie par le client : fiche formation + son inscription. */
export type ClientCourseDTO = CourseDTO & {
  enrollmentId: string;
  progressPercent: number;
  certificateId?: string;
  enrolledAt: string;
  description?: string;
};

/** Ticket de support du client (champs optionnels renvoyés par l'API devis/support). */
export type ClientTicketDTO = TicketDTO & { category?: string; description?: string; userPhone?: string };

export interface ClientStatsDTO {
  quotes: number;
  /** Propositions chiffrées en attente de la décision du client. */
  quotesAwaitingDecision: number;
  orders: number;
  /** Commandes non livrées et non annulées. */
  ordersInProgress: number;
  /** Total des commandes payées (paymentStatus SUCCES), en FCFA. */
  totalPaidFCFA: number;
  bookings: number;
  /** Réservations confirmées ou en cours. */
  upcomingBookings: number;
  courses: number;
  certificates: number;
  openTickets: number;
}

/** Statut d'une mission tel que vu par le prestataire (étapes terrain détaillées). */
export type ProMissionStatus = "DISPONIBLE" | "ACCEPTEE" | "EN_ROUTE" | "SUR_SITE" | "TRAVAUX_EN_COURS" | "TERMINEE" | "ANNULEE";
/** Étapes que le prestataire assigné peut déclarer (dans cet ordre). */
export type ProMissionStep = "EN_ROUTE" | "SUR_SITE" | "TRAVAUX_EN_COURS" | "TERMINEE";

export interface ProMissionDTO {
  id: string;
  title: string;
  description: string;
  clientName: string;
  /** Masqué (chaîne vide) tant que la mission n'est pas acceptée par CE prestataire. */
  clientPhone: string;
  /** Adresse + région. */
  location: string;
  region: string;
  /** Spécialité demandée (ex. « Électricité »). */
  pole: string;
  rewardFCFA: number;
  scheduledDate: string;
  status: ProMissionStatus;
  /** Vrai si la demande est adressée nominativement à ce prestataire (réservation directe). */
  isDirect: boolean;
  /** Nom du prestataire assigné (vide pour une mission ouverte). */
  assignedPro?: string;
  acceptedAt?: string;
  completedAt?: string;
  technicianReport?: string;
  completionPhoto?: string;
  createdAt: string;
}

/** Fiche prestataire du compte connecté (fiche Marketplace + réglages). */
export type ProProfileDTO = ProfessionalDTO & {
  userId: string;
  /** Villes / quartiers d'intervention. */
  coverageAreas: string[];
  /** Disponible pour de nouvelles demandes (interrupteur En ligne / Indisponible). */
  isOnline: boolean;
  /** Statut du profil Prestataire du compte. */
  profileStatus: "ACTIVE" | "PENDING";
  /** false tant que le prestataire n'a jamais enregistré sa fiche. */
  exists: boolean;
};

/** Champs que le prestataire peut modifier (POST/PUT /api/pro/profile). Tous facultatifs en PUT. */
export interface ProProfileUpdateDTO {
  fullName?: string;
  category?: ProfessionalDTO["category"];
  region?: string;
  /** 9 chiffres (avec ou sans +221). */
  phone?: string;
  avatar?: string;
  hourlyRateFCFA?: number;
  skills?: string[];
  bio?: string;
  coverageAreas?: string[];
  /** Alias : `available`. */
  isOnline?: boolean;
  available?: boolean;
}

export interface ProStatsDTO {
  isOnline: boolean;
  availableMissions: number;
  activeMissions: number;
  completedMissions: number;
  totalEarnedFCFA: number;
  availableBalanceFCFA: number;
  rating: number;
  reviewsCount: number;
  verified: boolean;
  portfolioCount: number;
}

export type ProPayoutMethod = "WAVE" | "ORANGE_MONEY" | "FREE_MONEY";

export interface ProPayoutDTO {
  id: string;
  /** Référence affichée au prestataire (= id). */
  transactionRef: string;
  amountFCFA: number;
  paymentMethod: ProPayoutMethod | "VIREMENT";
  phone: string;
  status: "EN_ATTENTE" | "PAYE" | "REJETE";
  requestedAt: string;
  processedAt?: string;
}

export interface ProEarningsDTO {
  /** Somme des rémunérations des missions TERMINEE du prestataire. */
  totalEarnedFCFA: number;
  /** Retraits demandés ou payés (hors rejetés). */
  paidOutFCFA: number;
  /** Dont retraits encore en attente de traitement. */
  pendingPayoutFCFA: number;
  /** totalEarned − paidOut (jamais négatif) : plafond d'une demande de retrait. */
  availableBalanceFCFA: number;
}

export interface PortfolioItemDTO {
  id: string;
  proUserId: string;
  proName: string;
  title: string;
  description: string;
  /** Spécialité affichée (ex. « Installation Solaire & Onduleurs »). */
  specialty: string;
  category: string;
  location: string;
  estimatedCostFCFA?: number;
  executionTime?: string;
  guaranteePeriod?: string;
  mainMediaUrl: string;
  mainMediaType: "image" | "video";
  /** 0 à 3 photos (URL renvoyées par POST /api/upload). */
  galleryImages: string[];
  /** false = masquée du profil public. */
  isActive: boolean;
  completedAt?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface PortfolioInputDTO {
  title: string;
  description?: string;
  specialty?: string;
  location: string;
  estimatedCostFCFA?: number;
  executionTime?: string;
  guaranteePeriod?: string;
  mainMediaUrl: string;
  mainMediaType?: "image" | "video";
  galleryImages?: string[];
  isActive?: boolean;
}

/** Limites appliquées par l'API (identiques en mode démo). */
export const WORKSPACE_LIMITS = {
  minPayoutFCFA: 5000,
  maxPayoutFCFA: 5_000_000,
  maxPortfolioItems: 30,
  maxGalleryImages: 3,
  minHourlyRateFCFA: 500,
  maxHourlyRateFCFA: 1_000_000,
  maxSkills: 20,
  maxCoverageAreas: 30,
} as const;

/* ================================================================== */
/* Schémas de validation (formulaires ET faux serveur, mêmes règles)   */
/* ================================================================== */

/** Spécialités acceptées pour une fiche prestataire (= ProfessionalDTO["category"]). */
export const PRO_CATEGORIES = [
  "Réseau & Fibre",
  "Vidéosurveillance",
  "Électricité",
  "Développement Software",
  "Plomberie",
  "Climatisation",
  "Mécanique Auto",
  "Comptabilité",
  "Droit / Juridique",
  "Architecture",
] as const;

export const PRO_PAYOUT_METHODS = ["WAVE", "ORANGE_MONEY", "FREE_MONEY"] as const;
export const PRO_MISSION_STEPS = ["EN_ROUTE", "SUR_SITE", "TRAVAUX_EN_COURS", "TERMINEE"] as const;

/** Catégories proposées pour un ticket créé depuis l'espace client (champ `category` de ticketCreateSchema, domaine support). */
export const CLIENT_TICKET_CATEGORIES = [
  "Devis & projets",
  "Commande & livraison",
  "Intervention d'un technicien",
  "Formation Academy",
  "Facturation & paiement",
  "Compte & sécurité",
  "Autre demande",
] as const;

/**
 * URL d'un média déjà téléversé (POST /api/upload) : https://, chemin du site (/images/…), blob: (mode démo)
 * ou data:image|video;base64 (mode démo, petits fichiers). Tout autre schéma (javascript:, http:…) est refusé.
 */
const MEDIA_URL = /^(https:\/\/[^\s<>"']+|\/(?!\/)[^\s<>"']*|blob:[^\s<>"']+|data:(image|video)\/[\w.+-]+;base64,[A-Za-z0-9+/=]+)$/;
export const mediaUrl = (label = "Le média") =>
  z
    .string({ message: `${label} est obligatoire.` })
    .trim()
    .min(1, `${label} est obligatoire.`)
    .max(1_500_000, `${label} : fichier trop volumineux.`)
    .refine((v) => MEDIA_URL.test(v), `${label} n'est pas valide : téléversez le fichier depuis ce formulaire.`);

/** "" (champ vide d'un formulaire) → undefined. */
const emptyToUndefined = <T extends z.ZodTypeAny>(schema: T) => z.union([z.literal("").transform(() => undefined), schema]).optional();

/**
 * Fiche prestataire (POST /api/pro/profile à la création). En mise à jour (PUT, ou POST sur une fiche existante) :
 * `proProfileUpdateSchema` (tous les champs facultatifs, mêmes règles). Champs inconnus ignorés (rating, verified…).
 */
export const proProfileSchema = z.object({
  fullName: shortText("Le nom", { min: 2, max: 120 }),
  category: oneOf(PRO_CATEGORIES, "La spécialité"),
  region: shortText("La région", { min: 2, max: 60 }),
  phone: phoneSN("Le téléphone"),
  avatar: emptyToUndefined(mediaUrl("La photo de profil")),
  hourlyRateFCFA: amountFCFA("Le tarif horaire", { min: WORKSPACE_LIMITS.minHourlyRateFCFA, max: WORKSPACE_LIMITS.maxHourlyRateFCFA }),
  skills: tagList("Compétence", { max: WORKSPACE_LIMITS.maxSkills, itemMax: 60 }).default([]),
  bio: longText("La présentation", { required: false, max: 5000 }).optional(),
  coverageAreas: tagList("Zone d'intervention", { max: WORKSPACE_LIMITS.maxCoverageAreas, itemMax: 60 }).default([]),
  isOnline: z.boolean().optional(),
  available: z.boolean().optional(),
});
export const proProfileUpdateSchema = proProfileSchema.partial().extend({
  skills: tagList("Compétence", { max: WORKSPACE_LIMITS.maxSkills, itemMax: 60 }).optional(),
  coverageAreas: tagList("Zone d'intervention", { max: WORKSPACE_LIMITS.maxCoverageAreas, itemMax: 60 }).optional(),
});
export type ProProfileInput = z.output<typeof proProfileSchema>;
export type ProProfileUpdateInput = z.output<typeof proProfileUpdateSchema>;

/** Demande de retrait (POST /api/pro/payouts/request). Le plafond « solde disponible » est vérifié par le serveur. */
export const proPayoutSchema = z.object({
  amountFCFA: amountFCFA("Le montant", { min: WORKSPACE_LIMITS.minPayoutFCFA, max: WORKSPACE_LIMITS.maxPayoutFCFA }),
  paymentMethod: oneOf(PRO_PAYOUT_METHODS, "L'opérateur"),
  phone: phoneSN("Le numéro de retrait"),
});
export type ProPayoutInput = z.output<typeof proPayoutSchema>;

/** Avancement d'une mission (PUT /api/pro/missions/:id/status). */
export const proMissionStatusSchema = z.object({
  status: oneOf(PRO_MISSION_STEPS, "L'étape"),
  technicianReport: longText("Le rapport d'intervention", { required: false, max: 3000 }).optional(),
  completionPhoto: emptyToUndefined(mediaUrl("La photo de fin de chantier")),
});
export type ProMissionStatusInput = z.output<typeof proMissionStatusSchema>;

/** Décision / avancement d'une réservation Marketplace par le pro réservé (PUT /api/pro/bookings/:id/status). */
export const PRO_BOOKING_STATUSES = ["CONFIRMEE", "EN_COURS", "TERMINEE", "ANNULEE"] as const;
export const proBookingStatusSchema = z.object({
  status: oneOf(PRO_BOOKING_STATUSES, "Le statut"),
});
export type ProBookingStatusInput = z.output<typeof proBookingStatusSchema>;

/** Réalisation du portfolio (POST /api/pro/portfolio ; PUT : `portfolioUpdateSchema`, champs facultatifs). */
export const portfolioSchema = z.object({
  title: shortText("L'intitulé", { min: 3, max: 120 }),
  description: longText("La description", { required: false, max: 2000 }).optional(),
  specialty: shortText("La spécialité", { required: false, max: 80 }).optional(),
  location: shortText("La zone d'intervention", { min: 2, max: 120 }),
  estimatedCostFCFA: emptyToUndefined(amountFCFA("Le coût indicatif", { min: 0, max: 100_000_000 })),
  executionTime: shortText("Le délai d'exécution", { required: false, max: 60 }).optional(),
  guaranteePeriod: shortText("La garantie", { required: false, max: 60 }).optional(),
  mainMediaUrl: mediaUrl("La photo ou vidéo principale"),
  mainMediaType: oneOf(["image", "video"] as const, "Le type de média").default("image"),
  galleryImages: z.array(mediaUrl("La photo de chantier")).max(WORKSPACE_LIMITS.maxGalleryImages, "3 photos de chantier maximum.").default([]),
  isActive: z.boolean().optional(),
});
export const portfolioUpdateSchema = portfolioSchema.partial().extend({
  galleryImages: z.array(mediaUrl("La photo de chantier")).max(WORKSPACE_LIMITS.maxGalleryImages, "3 photos de chantier maximum.").optional(),
  mainMediaType: oneOf(["image", "video"] as const, "Le type de média").optional(),
});
export type PortfolioInput = z.output<typeof portfolioSchema>;


/* ================================================================== */
/* Spécification des routes                                            */
/* ================================================================== */

const D = "d-client-prestataire" as const;
const E401: EndpointError = { status: 401, when: "Pas de session valide" };
const E403_RO: EndpointError = { status: 403, when: "Jeton « Voir comme » (lecture seule)" };
const E403_PRO: EndpointError = { status: 403, when: "Rôle autre que PROFESSIONAL, ou profil Prestataire non validé (« en attente »)" };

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
    "Devis dont userId = utilisateur du jeton. La décision sur une proposition passe par PUT /api/quotes/:id/decision (domaine devis)."
  ),
  clientRead(
    "client.orders",
    "/api/client/orders",
    "{ orders: ClientOrderDTO[] } (plus récentes d'abord)",
    "Commandes dont userId = utilisateur du jeton, avec toutes leurs lignes (multi-vendeurs) et le statut logistique."
  ),
  clientRead(
    "client.bookings",
    "/api/client/bookings",
    "{ bookings: BookingDTO[] } (plus récentes d'abord)",
    "Réservations de techniciens dont clientId = utilisateur du jeton."
  ),
  clientRead(
    "client.courses",
    "/api/client/courses",
    "{ courses: ClientCourseDTO[] } — fiche formation + { enrollmentId, progressPercent, certificateId?, enrolledAt }",
    "Formations auxquelles l'utilisateur du jeton est inscrit (inscriptions dont userId = lui)."
  ),
  clientRead(
    "client.tickets",
    "/api/client/tickets",
    "{ tickets: ClientTicketDTO[] } (plus récents d'abord)",
    "Tickets de support dont userId = utilisateur du jeton. Création : POST /api/tickets (domaine support), corps validé par " +
      "ticketCreateSchema (contract/domains/quotes.ts) ; l'espace client propose les catégories CLIENT_TICKET_CATEGORIES."
  ),
  clientRead(
    "client.stats",
    "/api/client/stats",
    "{ stats: ClientStatsDTO }",
    "Compteurs calculés sur les seules données de l'utilisateur du jeton (aucun chiffre inventé)."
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
    request: "proProfileUpdateSchema (mêmes règles que POST, tous les champs facultatifs) — ex. { isOnline: false } ou { coverageAreas: [...] }",
    response: "{ profile: ProProfileDTO }",
    errors: [{ status: 400, when: "Corps invalide : { error, fieldErrors }" }, E401, E403_PRO, E403_RO, { status: 404, when: "Aucune fiche enregistrée (utiliser POST)" }],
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
      { status: 403, when: "provider.id d'une autre fiche que la sienne (sauf admin), rôle, profil en attente, ou lecture seule" },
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
      { status: 409, when: "Étape hors séquence ACCEPTEE → EN_ROUTE → SUR_SITE → TRAVAUX_EN_COURS → TERMINEE, ou mission close" },
    ],
    notes: "Prestataire assigné uniquement. TERMINEE enregistre completedAt, crédite la rémunération dans ses gains et incrémente completedJobs.",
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
      { status: 400, when: "Montant supérieur au solde disponible : { error, fieldErrors: { amountFCFA }, availableBalanceFCFA }" },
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
      { status: 409, when: "Transition refusée : EN_ATTENTE → CONFIRMEE | ANNULEE ; CONFIRMEE → EN_COURS | ANNULEE ; EN_COURS → TERMINEE" },
    ],
    notes:
      "Le pro réservé (bookings.proId = sa fiche) accepte (CONFIRMEE) ou refuse (ANNULEE) une demande EN_ATTENTE reçue via la Marketplace, " +
      "puis en déclare l'avancement. Lecture des réservations : GET /api/marketplace/bookings (domaine boutique, `as: \"PRO\"`).",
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
    errors: [E401, { status: 403, when: "Sans proId : rôle autre que PROFESSIONAL ou profil en attente" }, { status: 404, when: "proId inconnu" }],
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
    errors: [{ status: 400, when: "Corps invalide : { error, fieldErrors }" }, E401, E403_PRO, { status: 403, when: "Réalisation d'un autre prestataire" }, E403_RO, { status: 404, when: "Réalisation introuvable" }],
    status: "done",
    owner: D,
  },
  {
    id: "pro.portfolio.delete",
    method: "DELETE",
    path: "/api/pro/portfolio/:id",
    auth: ["PROFESSIONAL"],
    response: "{ deletedId }",
    errors: [E401, E403_PRO, { status: 403, when: "Réalisation d'un autre prestataire" }, E403_RO, { status: 404, when: "Réalisation introuvable" }],
    status: "done",
    owner: D,
  },
];

/** Types réexportés pour les fonctions typées et les features (évite les imports croisés). */
export type { BookingDTO, QuoteRequestDTO };
