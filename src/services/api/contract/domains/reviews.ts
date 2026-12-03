/**
 * Contrat API — domaine AVIS (futur reviews-service).
 * Les clients notent un prestataire (intervention, réservation), un vendeur (commande livrée) ou un formateur
 * (formation suivie). L'administration voit l'indice de fiabilité de chaque professionnel et peut masquer un
 * avis abusif ; la suspension d'un compte passe par PUT /api/admin/users/:phone/status (domaine identité).
 *
 * Les schémas zod ci-dessous sont LA règle de validation : formulaire ET serveur (requêtes SQL paramétrées).
 */
import type { EndpointSpec } from "../endpoints";
import { intRange, longText, oneOf, z } from "@/shared/validation";
import type { ReliabilityLevel, ReviewSubjectType, ReviewTargetRole } from "@/domains/avis";

const OWNER = "d-client-prestataire" as const;
const E401 = { status: 401, when: "Pas de session valide" };
const E403 = { status: 403, when: "Rôle insuffisant ou jeton « Voir comme » (écriture)" };
const E400 = { status: 400, when: "Requête invalide : `{ error, fieldErrors }` (un message par champ)" };

/* ---------------- Données ---------------- */

export type ReviewStatus = "PUBLIE" | "MASQUE";

export interface ReviewDTO {
  id: string;
  subjectType: ReviewSubjectType;
  subjectId: string;
  /** Intitulé lisible (« Câblage d'un open space », « Commande CMD-2026-0002 »…) */
  subjectLabel: string;
  targetUserId: string;
  targetName: string;
  targetRole: ReviewTargetRole;
  authorId: string;
  authorName: string;
  /** 1 à 5 */
  rating: number;
  /** Notes par critère (1 à 5), facultatives — voir REVIEW_CRITERIA */
  criteria?: Record<string, number>;
  comment: string;
  status: ReviewStatus;
  createdAt: string;
}

/** Élément terminé que le client peut encore noter. */
export interface ReviewableItemDTO {
  subjectType: ReviewSubjectType;
  subjectId: string;
  subjectLabel: string;
  targetName: string;
  targetRole: ReviewTargetRole;
  date: string;
}

export interface ReliabilitySummaryDTO {
  average: number;
  count: number;
  lowCount: number;
  level: ReliabilityLevel;
}

/** Ligne du tableau « Fiabilité » de l'administration (un professionnel noté). */
export interface ReliabilityRowDTO extends ReliabilitySummaryDTO {
  userId: string;
  name: string;
  phone: string;
  roles: ReviewTargetRole[];
  accountStatus: "ACTIVE" | "SUSPENDED";
  /** false = fiche marketplace sans compte (rien à suspendre côté comptes) */
  hasAccount: boolean;
  lastReviewAt?: string;
}

/* ---------------- Validation ---------------- */

/** Commande : « <commande>~<vendeur> » (un avis par vendeur d'une commande multi-boutiques). */
const subjectId = z
  .string({ message: "L'élément est obligatoire." })
  .trim()
  .regex(/^[A-Za-z0-9._-]{1,80}(~[A-Za-z0-9._-]{1,80})?$/, "L'élément n'est pas valide.");

export const reviewCreateSchema = z.object({
  subjectType: oneOf(["MISSION", "BOOKING", "ORDER", "COURSE"] as const, "Le type d'élément"),
  subjectId,
  rating: intRange("La note", 1, 5),
  criteria: z
    .record(z.string().regex(/^[a-z]{3,20}$/, "Critère inconnu."), intRange("La note du critère", 1, 5))
    .optional(),
  comment: longText("Le commentaire", { required: false, max: 600 }).optional(),
});
export type ReviewCreateInput = z.infer<typeof reviewCreateSchema>;

export const adminReviewStatusSchema = z.object({ status: oneOf(["PUBLIE", "MASQUE"] as const, "Le statut") });

/* ---------------- Routes ---------------- */

const spec = (e: Omit<EndpointSpec, "status" | "owner">): EndpointSpec => ({ ...e, status: "done", owner: OWNER });

export const REVIEWS_ENDPOINTS: EndpointSpec[] = [
  spec({
    id: "reviews.pending",
    method: "GET",
    path: "/api/reviews/pending",
    auth: "user",
    response:
      "{ items: ReviewableItemDTO[] } — interventions / réservations terminées, commandes livrées, formations suivies à ≥ 50 %, pas encore notées",
    errors: [E401],
  }),
  spec({
    id: "reviews.mine",
    method: "GET",
    path: "/api/reviews/mine",
    auth: "user",
    response: "{ reviews: ReviewDTO[] } — avis donnés par le compte connecté",
    errors: [E401],
  }),
  spec({
    id: "reviews.create",
    method: "POST",
    path: "/api/reviews",
    auth: "user",
    request: "reviewCreateSchema { subjectType, subjectId, rating 1–5, criteria?, comment? (600 car. max, sans HTML) }",
    response: "{ review: ReviewDTO } (201)",
    errors: [
      E400,
      E401,
      { status: 403, when: "L'élément n'appartient pas au client connecté" },
      { status: 404, when: "Élément introuvable" },
      { status: 409, when: "Déjà noté, ou pas encore terminé (règle checkReviewable du domaine avis)" },
    ],
    notes:
      "Recalcule la note publique du professionnel (fiche marketplace : rating, reviewsCount ; formation : rating).",
  }),
  spec({
    id: "reviews.received",
    method: "GET",
    path: "/api/reviews/received",
    auth: ["PROFESSIONAL", "VENDEUR", "FORMATEUR"],
    response: "{ reviews: ReviewDTO[] (publiés), summary: ReliabilitySummaryDTO }",
    errors: [E401, E403],
  }),
  spec({
    id: "admin.reliability",
    method: "GET",
    path: "/api/admin/reliability",
    auth: ["ADMIN"],
    response: "{ rows: ReliabilityRowDTO[] } — du moins fiable au plus fiable",
    errors: [E401, E403],
  }),
  spec({
    id: "admin.reviews",
    method: "GET",
    path: "/api/admin/reviews",
    auth: ["ADMIN"],
    request: "?userId= (professionnel noté)",
    response: "{ reviews: ReviewDTO[] } — avis masqués compris",
    errors: [E401, E403],
  }),
  spec({
    id: "admin.reviews.status",
    method: "PUT",
    path: "/api/admin/reviews/:id/status",
    auth: ["ADMIN"],
    request: "adminReviewStatusSchema { status: PUBLIE | MASQUE }",
    response: "{ review: ReviewDTO }",
    errors: [E400, E401, E403, { status: 404, when: "Avis introuvable" }],
    notes: "Un avis masqué ne compte plus dans la note publique ni dans l'indice de fiabilité.",
  }),
];
