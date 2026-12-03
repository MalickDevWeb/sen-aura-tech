/** Contrat API — PAIEMENTS : filtres des listes de l'administration (paramètres de la requête). */
import { oneOf, z } from "@/shared/validation";
import {
  emptyToUndefined,
  operator,
  PAYMENT_PURPOSES,
  PAYMENT_STATUSES,
  PAYOUT_ORIGINS,
  PAYOUT_STATUSES,
} from "./payments.schemas";

/** Filtres de la liste admin (query string). */
export const adminPaymentsQuerySchema = z.object({
  status: oneOf([...PAYMENT_STATUSES, "ALL"] as const, "Le statut").default("EN_ATTENTE"),
  purpose: z.preprocess(emptyToUndefined, oneOf(PAYMENT_PURPOSES, "L'objet").optional()),
  method: z.preprocess(emptyToUndefined, operator().optional()),
  refundRequired: z.preprocess(emptyToUndefined, z.enum(["true", "false"]).optional()),
});

export const adminPayoutsQuerySchema = z.object({
  status: oneOf([...PAYOUT_STATUSES, "ALL"] as const, "Le statut").default("EN_ATTENTE"),
  origin: z.preprocess(emptyToUndefined, oneOf(PAYOUT_ORIGINS, "L'origine").optional()),
});
