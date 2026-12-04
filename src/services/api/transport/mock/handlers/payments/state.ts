/**
 * Faux serveur — PAIEMENTS : collections propres au domaine, ajoutées à la base simulée de façon paresseuse
 * (sans modifier db.ts ni le jeu de démo commun) et réglages des moyens d'encaissement.
 *
 * `operatorKeys` simule les variables d'environnement du serveur (WAVE_API_KEY…) : en démo, les deux opérateurs sont
 * « configurés » (opérateur simulé). Les tests peuvent les retirer pour vérifier le refus du mode AUTOMATIQUE.
 */
import { DEFAULT_PAYMENT_GATEWAYS } from "@/config/system-config/defaults-business";
import type {
  CollectionMode,
  PaymentDTO,
  PayoutDTO,
  PaymentMethodAdminDTO,
  PaymentMethodPublicDTO,
  PaymentOperator,
} from "../../../../contract/domains/payments.schemas";
import { PAYMENT_OPERATORS } from "../../../../contract/domains/payments.schemas";
import type { MockDbData } from "../../db";

export interface PaymentInitiation {
  key: string;
  method: PaymentOperator;
  mode: "redirect" | "manual";
  at: string;
}

export type StoredPayment = PaymentDTO & { initiations: PaymentInitiation[] };

export interface MethodSetting {
  enabled: boolean;
  mode: CollectionMode;
  merchantNumber?: string;
  updatedAt?: string;
}

/** Reversement (seule vérité des retraits) : la vue publique + qui l'a traité. */
export type StoredReversement = PayoutDTO & { number: string; processedBy?: string };

export interface PaymentsState {
  payments: StoredPayment[];
  paymentMethods: Record<PaymentOperator, MethodSetting>;
  /** Simulation des variables d'environnement du serveur (clés présentes ou non). */
  paymentOperatorKeys: Record<PaymentOperator, boolean>;
  /** Reversements (file unique des retraits, toutes origines). */
  reversements: StoredReversement[];
  /** Demandes publiées mais pas encore reçues (« origine:demande ») : simulation d'un événement en transit. */
  reversementsEnTransit: string[];
}

export type PaymentsDb = MockDbData & PaymentsState;

export const OPERATOR_LABELS: Record<PaymentOperator, string> = { wave: "Wave", orange_money: "Orange Money" };

/** Numéro marchand initial : ancienne configuration du site (paymentGateways) si présente, sinon la valeur d'usine. */
function defaultMerchant(d: MockDbData, op: PaymentOperator): string {
  const key = op === "wave" ? "wave" : "orangeMoney";
  const site = (d.config?.site as { paymentGateways?: Record<string, { accountNumber?: string }> } | null)
    ?.paymentGateways?.[key]?.accountNumber;
  return site || DEFAULT_PAYMENT_GATEWAYS[key].accountNumber;
}

/** Ajoute (une seule fois) les collections du domaine. */
export function paymentsDb(d: MockDbData): PaymentsDb {
  const x = d as MockDbData & Partial<PaymentsState>;
  if (!x.payments) x.payments = [];
  if (!x.paymentOperatorKeys) x.paymentOperatorKeys = { wave: true, orange_money: true };
  if (!x.reversements) x.reversements = [];
  if (!x.reversementsEnTransit) x.reversementsEnTransit = [];
  if (!x.paymentMethods) {
    x.paymentMethods = {
      wave: { enabled: true, mode: "MANUEL", merchantNumber: defaultMerchant(d, "wave") },
      orange_money: { enabled: true, mode: "MANUEL", merchantNumber: defaultMerchant(d, "orange_money") },
    };
  }
  return x as PaymentsDb;
}

/** Opérateur d'un chemin (« wave », « orange-money », « orange_money ») ; null si inconnu. */
export function operatorFromPath(raw: string | undefined): PaymentOperator | null {
  const key = String(raw || "")
    .toLowerCase()
    .replace(/-/g, "_");
  return (PAYMENT_OPERATORS as readonly string[]).includes(key) ? (key as PaymentOperator) : null;
}

/** Mode réellement appliqué : AUTOMATIQUE seulement si les clés sont (toujours) présentes. */
export function effectiveMode(d: PaymentsDb, op: PaymentOperator): CollectionMode {
  return d.paymentMethods[op].mode === "AUTOMATIQUE" && d.paymentOperatorKeys[op] ? "AUTOMATIQUE" : "MANUEL";
}

export function toPublicMethod(d: PaymentsDb, op: PaymentOperator): PaymentMethodPublicDTO {
  const mode = effectiveMode(d, op);
  const merchant = d.paymentMethods[op].merchantNumber;
  return {
    operator: op,
    label: OPERATOR_LABELS[op],
    mode,
    ...(mode === "MANUEL" && merchant ? { merchantNumber: merchant } : {}),
  };
}

export function toAdminMethod(d: PaymentsDb, op: PaymentOperator): PaymentMethodAdminDTO {
  const s = d.paymentMethods[op];
  return {
    operator: op,
    label: OPERATOR_LABELS[op],
    enabled: s.enabled,
    mode: s.mode,
    ...(s.merchantNumber ? { merchantNumber: s.merchantNumber } : {}),
    keysConfigured: !!d.paymentOperatorKeys[op],
    ...(s.updatedAt ? { updatedAt: s.updatedAt } : {}),
  };
}

/** Réponse : le paiement sans ses données internes (initiations). */
export function toPaymentDto(p: StoredPayment): PaymentDTO {
  const { initiations: _initiations, ...dto } = p;
  void _initiations;
  return dto;
}

/** Paiement par identifiant ou par référence PAY-… */
export function findPayment(d: PaymentsDb, idOrRef: string): StoredPayment | undefined {
  const k = idOrRef.trim().toUpperCase();
  return d.payments.find((p) => p.id.toUpperCase() === k || p.reference.toUpperCase() === k);
}

/** Prochaine référence PAY-AAAA-NNNN (séquence annuelle). */
export function nextPaymentReference(d: PaymentsDb, at: string): string {
  const year = new Date(at).getFullYear();
  const prefix = `PAY-${year}-`;
  const max = d.payments
    .filter((p) => p.reference.startsWith(prefix))
    .reduce((m, p) => Math.max(m, Number(p.reference.slice(prefix.length)) || 0), 0);
  return `${prefix}${String(max + 1).padStart(4, "0")}`;
}

export const byNewest = (a: { createdAt: string }, b: { createdAt: string }) => b.createdAt.localeCompare(a.createdAt);

/** Référence opérateur déjà utilisée (paiement ou remboursement), sans tenir compte de la casse. */
export function operatorReferenceUsed(d: PaymentsDb, ref: string, exceptPaymentId?: string): boolean {
  const k = ref.toUpperCase();
  return d.payments.some(
    (p) =>
      (p.id !== exceptPaymentId && p.operatorReference?.toUpperCase() === k) ||
      p.refunds.some((r) => r.operatorReference.toUpperCase() === k),
  );
}
