/** Abonnements des profils pro : libellés des statuts, cycles et moyens de paiement prévus. */
import type { SubscriptionRowDTO } from "@/services/api/contract/domains/abonnements";
import type { BadgeTone } from "@/shared/ui";

export const SUBSCRIPTION_STATUS: Record<SubscriptionRowDTO["status"], { tone: BadgeTone; label: string }> = {
  ACTIVE: { tone: "success", label: "Active" },
  TRIAL: { tone: "info", label: "Essai gratuit" },
  PENDING_PAYMENT: { tone: "warning", label: "En attente de paiement" },
  EXPIRED: { tone: "danger", label: "Expirée" },
  SUSPENDED: { tone: "danger", label: "Suspendue" },
};

export const CYCLE_LABELS: Record<string, string> = {
  MONTHLY: "Mensuel",
  YEARLY: "Annuel",
  FREE: "Gratuit",
  LIFETIME: "À vie",
};

/** Moyens de paiement proposés pour une formule (le paiement lui-même se fait à part). */
export const SUBSCRIPTION_PAYMENT_OPTIONS = [
  { id: "WAVE", label: "Wave" },
  { id: "ORANGE_MONEY", label: "Orange Money" },
  { id: "FREE_MONEY", label: "Free Money" },
  { id: "CARD", label: "Carte bancaire" },
] as const;
export type SubscriptionPaymentOption = (typeof SUBSCRIPTION_PAYMENT_OPTIONS)[number]["id"];

/** Échéance utile : fin d'essai (TRIAL), sinon fin de la période payée. */
export const subscriptionEnd = (s: SubscriptionRowDTO) => (s.status === "TRIAL" ? s.trial_ends_at : s.expires_at);

/** Un abonnement en cours, fini ou expiré peut être prolongé (jamais une demande en attente). */
export const isRenewable = (s: SubscriptionRowDTO) => ["ACTIVE", "TRIAL", "EXPIRED"].includes(s.status);
