/** Contrat API, espaces client et prestataire : schémas zod des requêtes. */
import { amountFCFA, longText, oneOf, phoneSN, shortText, tagList, z } from "@/shared/validation";
import {
  PRO_MISSION_STEPS,
  PRO_PAYOUT_METHODS,
  SERVICE_PRICING_MODES,
  WORKSPACE_LIMITS,
  emptyToUndefined,
  mediaUrl,
} from "./dtos";

/**
 * Fiche prestataire (POST /api/pro/profile à la création). En mise à jour (PUT, ou POST sur une fiche existante) :
 * `proProfileUpdateSchema` (tous les champs facultatifs, mêmes règles). Champs inconnus ignorés (rating, verified…).
 */
const serviceOfferSchema = z
  .object({
    id: shortText("L'identifiant de la prestation", { min: 1, max: 80 }),
    title: shortText("Le titre", { min: 2, max: 120 }),
    description: longText("La description", { required: false, max: 2000 }).optional().default(""),
    pricingMode: oneOf(SERVICE_PRICING_MODES, "Le mode de tarification"),
    amountFCFA: amountFCFA("Le tarif", { min: WORKSPACE_LIMITS.minHourlyRateFCFA, max: 100_000_000 }).optional(),
    photos: z.array(mediaUrl("La photo de la prestation")).max(WORKSPACE_LIMITS.maxServiceOfferPhotos).default([]),
    videos: z.array(mediaUrl("La vidéo de la prestation")).max(1).default([]),
    isActive: z.boolean().default(true),
    isArchived: z.boolean().default(false),
  })
  .superRefine((offer, ctx) => {
    if (offer.pricingMode !== "QUOTE" && offer.amountFCFA === undefined) {
      ctx.addIssue({
        code: "custom",
        path: ["amountFCFA"],
        message: "Indiquez un montant pour ce mode de tarification.",
      });
    }
  });

export const proProfileSchema = z.object({
  fullName: shortText("Le nom", { min: 2, max: 120 }),
  category: shortText("La spécialité", { min: 2, max: 80 }),
  region: shortText("La région", { min: 2, max: 60 }),
  phone: phoneSN("Le téléphone"),
  avatar: emptyToUndefined(mediaUrl("La photo de profil")),
  hourlyRateFCFA: z
    .union([
      z.literal("").transform(() => undefined),
      amountFCFA("Le tarif horaire", {
        min: WORKSPACE_LIMITS.minHourlyRateFCFA,
        max: WORKSPACE_LIMITS.maxHourlyRateFCFA,
      }),
    ])
    .optional(),
  skills: tagList("Compétence", { max: WORKSPACE_LIMITS.maxSkills, itemMax: 60 }).default([]),
  bio: longText("La présentation", { required: false, max: 5000 }).optional(),
  coverageAreas: tagList("Zone d'intervention", { max: WORKSPACE_LIMITS.maxCoverageAreas, itemMax: 60 }).default([]),
  serviceOffers: z
    .array(serviceOfferSchema)
    .superRefine((offers, ctx) => {
      if (offers.filter((offer) => !offer.isArchived).length > WORKSPACE_LIMITS.maxServiceOffers) {
        ctx.addIssue({
          code: "custom",
          message: `Vous pouvez enregistrer au maximum ${WORKSPACE_LIMITS.maxServiceOffers} prestations hors archive.`,
        });
      }
      if (new Set(offers.map((offer) => offer.id)).size !== offers.length) {
        ctx.addIssue({ code: "custom", message: "Chaque prestation doit avoir un identifiant unique." });
      }
    })
    .default([]),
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
  galleryImages: z
    .array(mediaUrl("La photo de chantier"))
    .max(WORKSPACE_LIMITS.maxGalleryImages, "3 photos de chantier maximum.")
    .default([]),
  isActive: z.boolean().optional(),
});
export const portfolioUpdateSchema = portfolioSchema.partial().extend({
  galleryImages: z
    .array(mediaUrl("La photo de chantier"))
    .max(WORKSPACE_LIMITS.maxGalleryImages, "3 photos de chantier maximum.")
    .optional(),
  mainMediaType: oneOf(["image", "video"] as const, "Le type de média").optional(),
});
export type PortfolioInput = z.output<typeof portfolioSchema>;

/* ================================================================== */
/* Spécification des routes                                            */
/* ================================================================== */

export const D = "d-client-prestataire" as const;
