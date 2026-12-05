/**
 * Contrat API — Prestations, routes nouvelles du backend Rust (`/api/v1/prestations/...`).
 * Référence : api/contracts/v1/prestations.yaml (id `nouveau.prestations.admin.missions.publier`).
 *
 * L'administration publie une mission pour les prestataires : ouverte à toute une spécialité, ou adressée à une
 * fiche précise (demande directe). Elle peut partir d'un devis accepté (devisId) : les champs absents sont alors
 * repris du devis (client, intitulé, description, région, adresse). La mission apparaît ensuite dans la liste
 * « Demandes disponibles » des prestataires concernés (GET /api/pro/missions), au statut DISPONIBLE.
 *
 * L'admin peut aussi annuler une mission pas encore commencée, et le client sa réservation pas encore démarrée
 * (motifs : ./cancel-reason.ts).
 *
 * Le schéma zod ci-dessous est LA règle de validation : formulaire de l'admin ET serveur.
 */
import type { EndpointSpec } from "../endpoints";
import type { BookingDTO } from "../types";
import type { ProMissionDTO } from "./workspace/dtos";
import { amountFCFA, futureDate, longText, oneOf, personName, phoneSN, shortText, z } from "@/shared/validation";
import { PRO_CATEGORIES } from "./workspace/dtos";

const OWNER = "d-client-prestataire" as const;

/** Référence technique facultative (devis, compte, fiche) : lettres, chiffres, « . _ - ». */
const optRef = (label: string) =>
  z
    .union([
      z.literal("").transform(() => undefined),
      z
        .string()
        .trim()
        .regex(/^[A-Za-z0-9._-]{1,80}$/, `${label} n'est pas valide.`),
    ])
    .optional();

export const MISSION_PUBLISH_LIMITS = { maxRewardFCFA: 100_000_000, maxClientPriceFCFA: 100_000_000 } as const;

/** Règlement d'une mission (admin seulement) : rien à encaisser, à encaisser auprès du client, payé. */
export const MISSION_PAYMENT_STATUSES = ["SANS_OBJET", "A_ENCAISSER", "PAYE"] as const;
export type MissionPaymentStatus = (typeof MISSION_PAYMENT_STATUSES)[number];

/** MissionDto du contrat v1 : ProMissionDTO + prix client, règlement et annulation (champs admin). */
export interface MissionDTO extends ProMissionDTO {
  /** Montant à encaisser auprès du client à la fin (0 pour une mission issue d'un devis). */
  clientPriceFCFA?: number;
  paymentStatus?: MissionPaymentStatus;
  cancelledAt?: string;
  cancelReason?: string;
  /** ANNULEE après le départ du prestataire (interruption par l'admin). */
  interrupted?: boolean;
}

export const BOOKING_CANCELLED_BY = ["CLIENT", "PRESTATAIRE", "ADMIN"] as const;

/** ReservationDto du contrat v1 vue par le client : annulation possible tant que `canCancel`. */
export interface ClientBookingDTO extends BookingDTO {
  cancelledBy?: (typeof BOOKING_CANCELLED_BY)[number];
  cancelReason?: string;
  canCancel?: boolean;
}

/** POST /api/v1/prestations/admin/missions */
export const missionPublishSchema = z.object({
  devisId: optRef("Le devis"),
  category: oneOf(PRO_CATEGORIES, "La spécialité"),
  title: shortText("L'intitulé", { min: 2, max: 150 }),
  description: longText("La description", { min: 10, max: 3000 }),
  clientId: optRef("Le compte client"),
  clientName: personName("Le nom du client"),
  clientPhone: phoneSN("Le téléphone du client"),
  region: shortText("La région", { min: 2, max: 60 }),
  address: shortText("L'adresse", { min: 5, max: 200 }),
  rewardFCFA: amountFCFA("La rémunération", { min: 0, max: MISSION_PUBLISH_LIMITS.maxRewardFCFA }),
  /** Facultatif (0 par défaut) ; forcé à 0 par le serveur si devisId est présent (devis déjà payé). */
  clientPriceFCFA: z
    .union([
      z.literal("").transform(() => undefined),
      amountFCFA("Le prix client", { min: 0, max: MISSION_PUBLISH_LIMITS.maxClientPriceFCFA }),
    ])
    .optional(),
  scheduledDate: futureDate("La date d'intervention"),
  proId: optRef("Le prestataire"),
});
export type MissionPublishInput = z.input<typeof missionPublishSchema>;
export type MissionPublishData = z.output<typeof missionPublishSchema>;

export const PRESTATIONS_V1_ENDPOINTS: EndpointSpec[] = [
  {
    id: "nouveau.prestations.admin.missions.publier",
    method: "POST",
    path: "/api/v1/prestations/admin/missions",
    auth: ["ADMIN"],
    request:
      "missionPublishSchema { devisId?, category, title 2–150, description 10–3000, clientId?, clientName, clientPhone, region 2–60, address 5–200, rewardFCFA 0–100 000 000, clientPriceFCFA? 0–100 000 000 (forcé à 0 avec devisId), scheduledDate (aujourd'hui ou plus tard), proId? }",
    response: "201 { mission: MissionDTO } — statut DISPONIBLE (ouverte, ou directe si proId)",
    errors: [
      { status: 400, when: "Champ invalide : `{ error, fieldErrors }` (un message par champ)" },
      { status: 401, when: "Pas de session valide" },
      { status: 403, when: "Rôle autre qu'ADMIN, ou jeton « Voir comme »" },
      { status: 404, when: "Devis introuvable (devisId inconnu ou non accepté) / Ce professionnel est introuvable." },
      { status: 409, when: "Ce devis a été annulé : aucune mission ne peut plus en être publiée." },
      { status: 422, when: "Mission hors de la spécialité de ce prestataire." },
    ],
    notes:
      "Avec devisId, les champs absents sont repris du devis accepté. Mission directe : visible du seul prestataire destinataire ; ouverte : de tous les prestataires de la spécialité. Audit ADMIN_MISSION_PUBLISHED.",
    status: "done",
    owner: OWNER,
  },
  {
    id: "nouveau.prestations.admin.missions.annuler",
    method: "POST",
    path: "/api/v1/prestations/admin/missions/:id/annulation",
    auth: ["ADMIN"],
    request: "cancelReasonSchema { reason: texte 5–1000 (HTML refusé) } ; Idempotency-Key facultatif",
    response: "{ mission: MissionDTO } — statut ANNULEE, cancelledAt, cancelReason",
    errors: [
      { status: 400, when: "Indiquez le motif de l'annulation (5 caractères minimum)." },
      { status: 401, when: "Pas de session valide" },
      { status: 403, when: "Rôle autre qu'ADMIN, ou jeton « Voir comme »" },
      { status: 404, when: "Mission introuvable." },
      {
        status: 409,
        when: "Mission en route, sur site, en travaux ou terminée : « Cette mission a déjà commencé ou est close : elle ne peut plus être annulée. »",
      },
    ],
    notes:
      "Seulement DISPONIBLE ou ACCEPTEE ; rien n'est crédité au prestataire. Déjà ANNULEE → même réponse. " +
      "Admin → Missions → « Missions des prestataires » : action « Annuler la mission ». Audit ADMIN_MISSION_CANCELLED.",
    status: "done",
    owner: OWNER,
  },
  {
    id: "nouveau.prestations.admin.missions.interrompre",
    method: "POST",
    path: "/api/v1/prestations/admin/missions/:id/interruption",
    auth: ["ADMIN"],
    request: "cancelReasonSchema { reason: texte 5–1000 (HTML refusé) } ; Idempotency-Key facultatif",
    response: "{ mission: MissionDTO } — statut ANNULEE, interrupted vrai, cancelledAt, cancelReason",
    errors: [
      { status: 400, when: "Indiquez le motif de l'annulation (5 caractères minimum)." },
      { status: 401, when: "Pas de session valide" },
      { status: 403, when: "Rôle autre qu'ADMIN, ou jeton « Voir comme »" },
      { status: 404, when: "Mission introuvable." },
      {
        status: 409,
        when: "Mission DISPONIBLE, ACCEPTEE ou TERMINEE : « Seule une mission en route, sur site ou en travaux peut être interrompue (…) »",
      },
    ],
    notes:
      "Mission déjà partie qui ne sera pas terminée : rien n'est crédité au prestataire ni encaissé. Déjà ANNULEE → même " +
      "réponse. Admin → Missions → « Missions des prestataires » : action « Interrompre la mission ». Audit ADMIN_MISSION_INTERRUPTED.",
    status: "done",
    owner: OWNER,
  },
  {
    id: "nouveau.prestations.reservations.rattacher",
    method: "POST",
    path: "/api/v1/prestations/reservations/:id/rattachement",
    auth: "user",
    request: "{ token } — claimToken rendu par POST /api/marketplace/book sans session",
    response: "{ booking: MarketplaceBookingDTO } — la réservation invitée passe dans l'espace du client",
    errors: [
      { status: 400, when: "Jeton absent : « Le jeton de la réservation est obligatoire. »" },
      { status: 401, when: "Pas de session valide" },
      { status: 403, when: "Jeton « Voir comme », ou le prestataire réservé lui-même" },
      {
        status: 404,
        when: "Inconnue, déjà rattachée à un autre compte, jeton faux ou 24 h passées : « Réservation introuvable. »",
      },
    ],
    notes: "Une seule fois, sous 24 h ; déjà rattachée à ce compte → 200 sans changement. Audit BOOKING_CLAIMED.",
    status: "done",
    owner: OWNER,
  },
  {
    id: "nouveau.prestations.client.reservations.annuler",
    method: "POST",
    path: "/api/v1/prestations/client/reservations/:id/annulation",
    auth: "user",
    request: "bookingCancelSchema { reason?: texte ≤ 500 (HTML refusé) } ; Idempotency-Key facultatif",
    response: "{ booking: MarketplaceBookingDTO } — statut ANNULEE, cancelledBy CLIENT, canCancel false",
    errors: [
      { status: 400, when: "Le motif : 500 caractères maximum." },
      { status: 401, when: "Pas de session valide" },
      { status: 403, when: "Jeton « Voir comme »" },
      { status: 404, when: "Réservation inconnue ou d'un autre client : « Réservation introuvable. »" },
      {
        status: 409,
        when: "Réservation EN_COURS, TERMINEE ou déjà ANNULEE : « Cette réservation a déjà démarré ou est close : elle ne peut plus être annulée. Contactez le prestataire ou SEN AURA TECH. »",
      },
    ],
    notes:
      "Seulement la réservation du client connecté, EN_ATTENTE ou CONFIRMEE (GET /api/client/bookings renvoie canCancel). " +
      "Client → Techniciens réservés : bouton « Annuler ma réservation ». Audit BOOKING_CANCELLED_BY_CLIENT.",
    status: "done",
    owner: OWNER,
  },
];
