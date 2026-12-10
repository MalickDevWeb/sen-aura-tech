/**
 * Contrat API — PAIEMENTS : données échangées et validation, mêmes champs et messages que le backend (paiements.yaml).
 * Les clés API des opérateurs ne transitent JAMAIS par ces données : seul le booléen `keysConfigured` est exposé.
 */
import { amountFCFA, longText, oneOf, phoneSN, z } from "@/shared/validation";

/* ---------------- Valeurs fermées ---------------- */

/** Objet payé (côté écran). ORDER et EXPRESS_ORDER désignent tous deux une commande. */
export const PAYMENT_PURPOSES = [
  "ORDER",
  "EXPRESS_ORDER",
  "COURSE",
  "INVOICE",
  "SUBSCRIPTION",
  "QUOTE",
  "SERVICE",
  "DONATION",
] as const;
export type PaymentPurposeCode = (typeof PAYMENT_PURPOSES)[number];

export const PAYMENT_OPERATORS = ["wave", "orange_money"] as const;
export type PaymentOperator = (typeof PAYMENT_OPERATORS)[number];

export const PAYMENT_STATUSES = [
  "EN_ATTENTE",
  "CONFIRME",
  "ECHOUE",
  "ANNULE",
  "PARTIELLEMENT_REMBOURSE",
  "REMBOURSE",
] as const;
export type PaymentRecordStatus = (typeof PAYMENT_STATUSES)[number];

export const COLLECTION_MODES = ["MANUEL", "AUTOMATIQUE"] as const;
export type CollectionMode = (typeof COLLECTION_MODES)[number];

export const CONFIRMATION_CHANNELS = ["ADMIN", "OPERATEUR", "CONTEXTE_ORIGINE"] as const;
export const PAYOUT_ORIGINS = ["ACADEMY", "PRESTATIONS", "AMBASSADEURS", "PARTENAIRES"] as const;
export const PAYOUT_STATUSES = ["EN_ATTENTE", "PAYE", "REJETE"] as const;
export const PAYOUT_CHANNELS = ["WAVE", "ORANGE_MONEY", "FREE_MONEY", "VIREMENT"] as const;

/** « WAVE », « OM », « orange-money »… → wave | orange_money (sinon la saisie telle quelle, refusée ensuite). */
export function normalizeOperator(raw: unknown): string {
  const key = String(raw ?? "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
  return key === "om" || key === "orangemoney" ? "orange_money" : key;
}

/* ---------------- Données ---------------- */

export interface RefundDTO {
  id: string;
  amountFCFA: number;
  reason: string;
  operatorReference: string;
  refundedBy: string;
  refundedAt: string;
}

export interface PaymentDTO {
  id: string;
  /** PAY-AAAA-NNNN */
  reference: string;
  purpose: Exclude<PaymentPurposeCode, "EXPRESS_ORDER">;
  /** Référence de l'objet payé (CMD-…, inscription, FAC-…) */
  objectReference: string;
  /** Libellé lisible de l'objet (formule, formation, prestation) ; absent sur les paiements anciens. */
  objectLabel?: string;
  payerId?: string;
  payerName: string;
  payerPhone?: string;
  donorEmail?: string;
  projectSlug?: string;
  amountFCFA: number;
  method?: PaymentOperator;
  status: PaymentRecordStatus;
  operatorReference?: string;
  confirmedBy?: (typeof CONFIRMATION_CHANNELS)[number];
  confirmedAt?: string;
  failureReason?: string;
  refundedFCFA: number;
  refundRequired: boolean;
  refunds: RefundDTO[];
  createdAt: string;
  updatedAt: string;
}

export interface DonationCreateInput {
  donationId: string;
  amountFCFA: number;
  donorName: string;
  phone: string;
  email?: string;
  projectSlug?: string;
}

export interface DonationProjectTotalDTO {
  projectSlug: string;
  totalFCFA: number;
}

export interface DonationStatsDTO {
  totalFCFA: number;
  projects: DonationProjectTotalDTO[];
}

/** Étape suivante après l'initiation (DemarrageDto). */
export interface PaymentStartDTO {
  mode: "redirect" | "manual";
  /** Page de paiement de l'opérateur, ou conversation WhatsApp préremplie */
  url: string;
  instructions?: string;
  merchantNumber?: string;
}

export interface PaymentMethodPublicDTO {
  operator: PaymentOperator;
  label: string;
  mode: CollectionMode;
  merchantNumber?: string;
}

export interface PaymentMethodAdminDTO extends PaymentMethodPublicDTO {
  enabled: boolean;
  keysConfigured: boolean;
  updatedAt?: string;
}

export interface PayoutDTO {
  id: string;
  /** Numéro RET-AAAA-NNNN attribué par paiements (facultatif pour le site). */
  number?: string;
  origin: (typeof PAYOUT_ORIGINS)[number];
  requestId: string;
  beneficiaryId?: string;
  beneficiaryRef?: string;
  beneficiaryName?: string;
  amountFCFA: number;
  method: (typeof PAYOUT_CHANNELS)[number];
  phone?: string;
  bankAccount?: string;
  status: (typeof PAYOUT_STATUSES)[number];
  transactionRef?: string;
  notes?: string;
  requestedAt: string;
  processedAt?: string;
}

/* ---------------- Validation ---------------- */

export const operator = (label = "Le moyen de paiement") =>
  z.preprocess(normalizeOperator, z.enum(PAYMENT_OPERATORS, { message: `${label} n'est pas valide.` }));

/** Référence chez l'opérateur ou de versement : 4 à 60 caractères. */
export const operatorRef = (label = "La référence de transaction") =>
  z
    .string({ message: `${label} est obligatoire.` })
    .trim()
    .regex(/^[A-Za-z0-9._/-]{4,60}$/, `${label} : 4 à 60 caractères (lettres, chiffres, . _ / -).`);

/** Messages de TraiterReversement (communs à paiements et aux routes historiques academy / ambassadeurs). */
export const PAYOUT_REF_REQUIRED = "Saisissez la référence de la transaction effectuée.";
export const PAYOUT_REJECT_REASON = "Indiquez le motif du rejet (5 caractères minimum).";

const optionalNote = (label: string) => longText(label, { required: false, max: 1000 }).optional();
export const emptyToUndefined = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);

export const paymentInitiateSchema = z.object({
  purpose: oneOf(PAYMENT_PURPOSES, "L'objet du paiement"),
  reference: z
    .string({ message: "La référence est obligatoire." })
    .trim()
    .regex(/^[A-Za-z0-9_-]{1,80}$/, "La référence n'est pas valide."),
  method: operator(),
  phone: z.preprocess(emptyToUndefined, phoneSN().optional()),
});
export type PaymentInitiateInput = z.input<typeof paymentInitiateSchema>;

export const paymentConfirmSchema = z.object({
  operatorReference: z.preprocess(emptyToUndefined, operatorRef().optional()),
  note: optionalNote("La note"),
});

export const paymentFailSchema = z.object({ reason: optionalNote("Le motif") });

export const paymentRefundSchema = z.object({
  amountFCFA: amountFCFA("Le montant", { min: 1 }),
  reason: longText("Le motif", { min: 5, max: 1000 }),
  operatorReference: operatorRef("La référence du remboursement"),
});

export const payoutDecisionSchema = z
  .object({
    decision: oneOf(["PAYE", "REJETE"] as const, "La décision").default("PAYE"),
    transactionRef: z.preprocess(emptyToUndefined, operatorRef().optional()),
    notes: longText("La note", { required: false, max: 1000 }).optional(),
  })
  .superRefine((v, ctx) => {
    if (v.decision === "PAYE" && !v.transactionRef)
      ctx.addIssue({
        code: "custom",
        path: ["transactionRef"],
        message: PAYOUT_REF_REQUIRED,
      });
    if (v.decision === "REJETE" && (v.notes ?? "").length < 5)
      ctx.addIssue({ code: "custom", path: ["notes"], message: PAYOUT_REJECT_REASON });
  });

export const MERCHANT_NUMBER_REQUIRED = "Saisissez le numéro marchand (mode manuel).";

export const paymentMethodUpdateSchema = z
  .object({
    enabled: z.boolean({ message: "Indiquez si le moyen est activé." }),
    mode: oneOf(COLLECTION_MODES, "Le mode"),
    merchantNumber: z.preprocess(emptyToUndefined, phoneSN("Le numéro marchand").optional()),
  })
  .superRefine((v, ctx) => {
    if (v.enabled && v.mode === "MANUEL" && !v.merchantNumber)
      ctx.addIssue({ code: "custom", path: ["merchantNumber"], message: MERCHANT_NUMBER_REQUIRED });
  });
export type PaymentMethodUpdateInput = z.input<typeof paymentMethodUpdateSchema>;
