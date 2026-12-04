/**
 * Barèmes datés de l'administration (données de référence) : un barème est une suite de versions
 * `validFrom` / `validTo`, en ajout seul et sans chevauchement. Publier une version ferme la précédente
 * (validTo = validFrom de la nouvelle) ; ce qui a déjà été créé garde la valeur figée de sa version.
 *
 * Références : api/contracts/v1/{paiements,academy,ambassadeurs,partenaires,documents,abonnements}.yaml.
 * Les schémas zod ci-dessous valident le formulaire de publication ET le faux serveur.
 */
import { intRange, oneOf, z } from "@/shared/validation";
import { PAYOUT_ORIGINS } from "./payments.schemas";

/* ---------------- Données ---------------- */

/** Champs communs à toutes les versions d'un barème. */
export interface ScaleVersionDTO {
  id: string;
  validFrom: string;
  /** Absente = version en vigueur (ou dernière version future). */
  validTo?: string;
  /** Identifiant du compte auteur. */
  publishedBy: string;
  /** Nom de l'auteur, résolu à la lecture (« Compte supprimé » si anonymisé) ; absent d'une réponse ancienne. */
  publishedByName?: string;
}

export type PayoutOrigin = (typeof PAYOUT_ORIGINS)[number];

/** Retraits d'une origine (paiements). */
export interface BaremeReversementDTO extends ScaleVersionDTO {
  origin: PayoutOrigin;
  minimumFCFA: number;
  maximumFCFA: number;
  singlePending: boolean;
}

/** Part formateur des inscriptions payées (academy). */
export interface BaremeAcademyDTO extends ScaleVersionDTO {
  trainerPercent: number;
}

/** Tranche : montant minimum → taux (ambassadeurs, partenaires). */
export interface ScaleTierDTO {
  minFCFA: number;
  ratePercent: number;
}

export interface BaremeCommissionDTO extends ScaleVersionDTO {
  tiers: ScaleTierDTO[];
  defaultAmbassadorRate: number;
}

export interface BaremePartenaireDTO extends ScaleVersionDTO {
  tiers: ScaleTierDTO[];
}

export interface BaremeFiscalDTO extends ScaleVersionDTO {
  vatRate: number;
  eurRateFCFA: number;
  usdRateFCFA: number;
  /** Vrai pour la version valable maintenant. */
  current: boolean;
  createdAt: string;
}

export interface TarifFormuleDTO extends ScaleVersionDTO {
  planId: string;
  priceMonthlyFCFA: number;
  priceYearlyFCFA: number;
  trialDays: number;
  createdAt: string;
}

/* ---------------- Messages du contrat ---------------- */

export const SCALE_MESSAGES = {
  reversement: {
    invalid: "Barème invalide : le minimum doit être ≥ 1 et le maximum ≥ au minimum.",
    conflict: "Le barème a été modifié entre-temps. Rechargez la page.",
    past: "Un barème ne peut pas prendre effet dans le passé.",
  },
  standard: {
    invalid: "Données invalides.",
    conflict: "Le barème a été modifié entre-temps. Rechargez la page.",
    past: "Un barème ne peut pas prendre effet dans le passé.",
  },
  fiscal: {
    invalid: "Barème invalide : TVA entre 0 et 100 %, taux de change positifs.",
    conflict: "Le barème a changé entre-temps. Rechargez puis réessayez.",
    past: "Un barème ne peut pas s'appliquer à une date passée.",
  },
  tarif: {
    invalid: "Tarif invalide : prix entiers en FCFA ≥ 0 et jours d'essai entre 0 et 365.",
    conflict: "Le tarif a été modifié entre-temps. Rechargez puis réessayez.",
    past: "Un nouveau tarif ne peut pas commencer dans le passé.",
    unknownPlan: "Formule introuvable.",
  },
} as const;

/** Marge tolérée entre l'écran et le serveur pour « maintenant » (horloges, latence). */
const NOW_TOLERANCE_MS = 5 * 60 * 1000;

/** Règle « jamais rétroactif » : la date de début est-elle passée ? (formulaire ET serveur → 422) */
export function isPastValidFrom(validFrom: string | undefined, now = Date.now()): boolean {
  return !!validFrom && Date.parse(validFrom) < now - NOW_TOLERANCE_MS;
}

/* ---------------- Validation ---------------- */

const validFrom = z
  .string({ message: "La date de début est obligatoire." })
  .trim()
  .refine((v) => !Number.isNaN(Date.parse(v)), "La date de début n'est pas valide.");

const percent = (label: string, min: number) => intRange(label, min, 100);

const tiers = z
  .array(
    z.object({
      minFCFA: intRange("Le seuil", 0, 1_000_000_000),
      ratePercent: percent("Le taux", 1),
    }),
    { message: "Les tranches sont obligatoires." },
  )
  .min(1, "Au moins une tranche.")
  .max(10, "10 tranches au plus.")
  .refine((list) => list[0]?.minFCFA === 0, "La première tranche commence à 0 FCFA.")
  .refine(
    (list) => list.every((t, i) => i === 0 || t.minFCFA > list[i - 1].minFCFA),
    "Les seuils doivent être strictement croissants.",
  );

export const baremeReversementSchema = z
  .object({
    origin: oneOf(PAYOUT_ORIGINS, "L'origine"),
    minimumFCFA: intRange("Le minimum", 1, 1_000_000_000),
    maximumFCFA: intRange("Le maximum", 1, 1_000_000_000),
    singlePending: z.boolean().optional(),
    validFrom: validFrom.optional(),
  })
  .refine((v) => v.maximumFCFA >= v.minimumFCFA, {
    message: "Le maximum doit être supérieur ou égal au minimum.",
    path: ["maximumFCFA"],
  });
export type BaremeReversementInput = z.input<typeof baremeReversementSchema>;

export const baremeAcademySchema = z.object({
  trainerPercent: percent("La part formateur", 0),
  validFrom: validFrom.optional(),
});
export type BaremeAcademyInput = z.input<typeof baremeAcademySchema>;

export const baremeCommissionSchema = z.object({
  tiers,
  defaultAmbassadorRate: percent("Le taux par défaut", 1),
  validFrom: validFrom.optional(),
});
export type BaremeCommissionInput = z.input<typeof baremeCommissionSchema>;

export const baremePartenaireSchema = z.object({ tiers, validFrom: validFrom.optional() });
export type BaremePartenaireInput = z.input<typeof baremePartenaireSchema>;

const exchangeRate = (label: string) =>
  z.coerce
    .number({ message: `${label} doit être un nombre.` })
    .positive(`${label} doit être positif.`)
    .refine((n) => Number(n.toFixed(6)) === n, `${label} : 6 décimales au plus.`);

export const baremeFiscalSchema = z.object({
  validFrom,
  vatRate: percent("La TVA", 0),
  eurRateFCFA: exchangeRate("Le taux EUR"),
  usdRateFCFA: exchangeRate("Le taux USD"),
});
export type BaremeFiscalInput = z.input<typeof baremeFiscalSchema>;

export const tarifFormuleSchema = z.object({
  planId: z
    .string({ message: "La formule est obligatoire." })
    .trim()
    .regex(/^[a-z0-9_-]{1,100}$/, "La formule n'est pas valide."),
  priceMonthlyFCFA: intRange("Le prix mensuel", 0, 100_000_000),
  priceYearlyFCFA: intRange("Le prix annuel", 0, 1_000_000_000),
  trialDays: intRange("Les jours d'essai", 0, 365),
  validFrom: validFrom.optional(),
});
export type TarifFormuleInput = z.input<typeof tarifFormuleSchema>;
