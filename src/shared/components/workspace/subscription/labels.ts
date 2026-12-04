/** Abonnements des profils pro : libellés des statuts, cycles et moyens de paiement prévus. */
import { isTrialRequest, type SubscriptionRowDTO } from "@/services/api/contract/domains/abonnements";
import type { BadgeTone } from "@/shared/ui";

export const SUBSCRIPTION_STATUS: Record<SubscriptionRowDTO["status"], { tone: BadgeTone; label: string }> = {
  ACTIVE: { tone: "success", label: "Active" },
  TRIAL: { tone: "info", label: "Essai gratuit" },
  PENDING_PAYMENT: { tone: "warning", label: "En attente de paiement" },
  EXPIRED: { tone: "danger", label: "Expirée" },
  SUSPENDED: { tone: "danger", label: "Suspendue" },
};

/** Libellé affiché : une demande d'essai non démarrée n'attend pas de paiement mais la validation de l'admin. */
export const subscriptionStatus = (s: SubscriptionRowDTO) =>
  isTrialRequest(s)
    ? { tone: "info" as BadgeTone, label: "Essai gratuit — en attente de validation" }
    : SUBSCRIPTION_STATUS[s.status];

/** Demande à régler par Wave / Orange Money (en attente, payante). */
export const isPayable = (s?: SubscriptionRowDTO) => !!s && s.status === "PENDING_PAYMENT" && s.price_fcfa > 0;

export const CYCLE_LABELS: Record<string, string> = {
  MONTHLY: "Mensuel",
  YEARLY: "Annuel",
  FREE: "Gratuit",
  LIFETIME: "À vie",
};

/**
 * Moyens de paiement proposés pour une formule : ceux que l'étape de paiement sait encaisser (Wave, Orange Money).
 * Le contrat accepte aussi FREE_MONEY et CARD, sans encaissement en ligne pour l'instant : ils ne sont pas proposés.
 */
export const SUBSCRIPTION_PAYMENT_OPTIONS = [
  { id: "WAVE", label: "Wave", operator: "wave" },
  { id: "ORANGE_MONEY", label: "Orange Money", operator: "orange_money" },
] as const;
export type SubscriptionPaymentOption = (typeof SUBSCRIPTION_PAYMENT_OPTIONS)[number]["id"];

/** Échéance utile : fin d'essai (TRIAL), sinon fin de la période payée. */
export const subscriptionEnd = (s: SubscriptionRowDTO) => (s.status === "TRIAL" ? s.trial_ends_at : s.expires_at);

/** Un abonnement en cours, fini ou expiré peut être prolongé (jamais une demande en attente). */
export const isRenewable = (s: SubscriptionRowDTO) => ["ACTIVE", "TRIAL", "EXPIRED"].includes(s.status);

/** Opérateur de l'étape de paiement correspondant au moyen prévu (Wave par défaut). */
export const operatorOf = (method?: string) =>
  SUBSCRIPTION_PAYMENT_OPTIONS.find((m) => m.id === method)?.operator ?? "wave";
