/**
 * Mappeurs du domaine PAIEMENTS (contrat : contract/domains/payments.schemas.ts).
 * Règle de prudence : un statut illisible devient EN_ATTENTE (jamais un faux « confirmé »), un mode illisible
 * devient MANUEL (jamais de redirection inventée), des clés illisibles = non configurées.
 */
import {
  COLLECTION_MODES,
  CONFIRMATION_CHANNELS,
  normalizeOperator,
  PAYMENT_OPERATORS,
  PAYMENT_STATUSES,
  PAYOUT_CHANNELS,
  PAYOUT_ORIGINS,
  PAYOUT_STATUSES,
  type PaymentDTO,
  type PaymentMethodAdminDTO,
  type PaymentMethodPublicDTO,
  type PaymentOperator,
  type PaymentStartDTO,
  type PayoutDTO,
  type RefundDTO,
} from "../contract/domains/payments.schemas";
import { f, mapper, type Field } from "./core";

const PURPOSES = ["ORDER", "COURSE", "INVOICE", "SUBSCRIPTION", "QUOTE", "SERVICE", "DONATION"] as const;

/** « WAVE », « OM », « orange-money » → wave | orange_money ; autre valeur → absent. */
const optOperator = (): Field<PaymentOperator | undefined> =>
  f.custom((v) => {
    const key = normalizeOperator(v);
    return (PAYMENT_OPERATORS as readonly string[]).includes(key) ? (key as PaymentOperator) : undefined;
  });

/** Opérateur d'une liste de moyens : valeur normalisée ; une valeur inconnue est écartée par `knownOperators`. */
const operator = (): Field<PaymentOperator> => f.custom((v) => normalizeOperator(v) as PaymentOperator);

export const toRefund = mapper<RefundDTO>({
  id: f.str(),
  amountFCFA: f.num(),
  reason: f.str(),
  operatorReference: f.str(),
  refundedBy: f.str(),
  refundedAt: f.date(),
});

export const toPayment = mapper<PaymentDTO>({
  id: f.str(),
  reference: f.str(),
  purpose: f.oneOf(PURPOSES, "ORDER"),
  objectReference: f.str(),
  objectLabel: f.optStr(),
  payerId: f.optStr(),
  payerName: f.str(),
  payerPhone: f.optStr(),
  donorEmail: f.optStr(),
  projectSlug: f.optStr(),
  amountFCFA: f.num(),
  method: optOperator(),
  status: f.oneOf(PAYMENT_STATUSES, "EN_ATTENTE"),
  operatorReference: f.optStr(),
  confirmedBy: f.optOneOf(CONFIRMATION_CHANNELS),
  confirmedAt: f.optDate(),
  failureReason: f.optStr(),
  refundedFCFA: f.num(),
  refundRequired: f.bool(),
  refunds: f.list(toRefund),
  createdAt: f.date(),
  updatedAt: f.date(),
});

/** Étape suivante : un mode inconnu est traité comme « manual » (instructions, jamais de redirection inventée). */
export const toPaymentStart = mapper<PaymentStartDTO>({
  mode: f.oneOf(["manual", "redirect"] as const, "manual"),
  url: f.str(),
  instructions: f.optStr(),
  merchantNumber: f.optStr(),
});

export const toPaymentMethodPublic = mapper<PaymentMethodPublicDTO>({
  operator: operator(),
  label: f.str(),
  mode: f.oneOf(COLLECTION_MODES, "MANUEL"),
  merchantNumber: f.optStr(),
});

export const toPaymentMethodAdmin = mapper<PaymentMethodAdminDTO>({
  operator: operator(),
  label: f.str(),
  mode: f.oneOf(COLLECTION_MODES, "MANUEL"),
  merchantNumber: f.optStr(),
  enabled: f.bool(),
  keysConfigured: f.bool(),
  updatedAt: f.optDate(),
});

/** Écarte les opérateurs inconnus d'une liste de moyens. */
export const knownOperators = <T extends { operator: string }>(list: T[]): T[] =>
  list.filter((m) => (PAYMENT_OPERATORS as readonly string[]).includes(m.operator));

export const toPayout = mapper<PayoutDTO>({
  id: f.str(),
  number: f.optStr(),
  origin: f.oneOf(PAYOUT_ORIGINS, "ACADEMY"),
  requestId: f.str(),
  beneficiaryId: f.optStr(),
  beneficiaryRef: f.optStr(),
  beneficiaryName: f.optStr(),
  amountFCFA: f.num(),
  method: f.oneOf(PAYOUT_CHANNELS, "WAVE"),
  phone: f.optStr(),
  bankAccount: f.optStr(),
  status: f.oneOf(PAYOUT_STATUSES, "EN_ATTENTE"),
  transactionRef: f.optStr(),
  notes: f.optStr(),
  requestedAt: f.date(),
  processedAt: f.optDate(),
});
