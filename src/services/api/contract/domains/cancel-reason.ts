/**
 * Motifs d'annulation : LA règle de validation, commune aux fenêtres « Annuler… » et au serveur.
 * Références : api/contracts/v1/devis.yaml (`nouveau.devis.admin.annuler`) et prestations.yaml
 * (`nouveau.prestations.admin.missions.annuler`, `nouveau.prestations.client.reservations.annuler`).
 */
import { longText, z } from "@/shared/validation";

export const CANCEL_REASON_REQUIRED = "Indiquez le motif de l'annulation (5 caractères minimum).";
export const CANCEL_REASON_LIMITS = { min: 5, max: 1000, bookingMax: 500 } as const;

/** Motif obligatoire de l'admin (devis accepté, mission) : texte multiligne de 5 à 1000 caractères, HTML refusé. */
export const cancelReasonSchema = z.object({
  reason: z.preprocess(
    (v) => (v == null ? "" : v),
    longText("Le motif", { min: 0, max: CANCEL_REASON_LIMITS.max, required: false }).refine(
      (v) => v.length >= CANCEL_REASON_LIMITS.min,
      CANCEL_REASON_REQUIRED,
    ),
  ),
});
export type CancelReasonInput = z.input<typeof cancelReasonSchema>;

/** Motif facultatif du client qui annule sa réservation : 500 caractères au plus, HTML refusé. */
export const bookingCancelSchema = z.object({
  reason: z.preprocess(
    (v) => (v == null ? "" : v),
    longText("Le motif", { min: 0, max: CANCEL_REASON_LIMITS.bookingMax, required: false }),
  ),
});
export type BookingCancelInput = z.input<typeof bookingCancelSchema>;
