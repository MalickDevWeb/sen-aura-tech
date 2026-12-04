/**
 * Domaine COMMERCE — annulation d'une commande (contrat : api/contracts/v1/commerce.yaml, AnnulerMaCommande, M17).
 * Fonctions pures, partagées par l'espace client et le faux serveur.
 */
import type { OrderStatus, PaymentStatus } from "./order";

/** Qui a annulé : le client, le vendeur, l'équipe, ou l'expiration (commande impayée dans le délai). */
export type CancelReason = "CLIENT" | "VENDEUR" | "ADMIN" | "EXPIREE";
export const CANCEL_REASONS: readonly CancelReason[] = ["CLIENT", "VENDEUR", "ADMIN", "EXPIREE"];

export const CANCEL_REASON_LABELS: Record<CancelReason, string> = {
  CLIENT: "Annulée par le client",
  VENDEUR: "Annulée par le vendeur",
  ADMIN: "Annulée par SEN AURA TECH",
  EXPIREE: "Annulée faute de paiement",
};

/** Délai de paiement d'une commande (réglage du backend, 72 h par défaut). */
export const ORDER_EXPIRY_HOURS = 72;

export const ORDER_ALREADY_PAID_MESSAGE =
  "Cette commande est déjà payée : contactez SEN AURA TECH pour l'annuler et être remboursé.";
export const ORDER_NOT_CANCELLABLE_MESSAGE =
  "Cette commande est déjà en préparation ou close : contactez SEN AURA TECH pour l'annuler.";

/** Le client peut-il annuler lui-même ? `null` si oui, sinon le message du contrat (409). */
export function clientCancelRefusal(status: OrderStatus, paymentStatus: PaymentStatus): string | null {
  if (paymentStatus === "SUCCES") return ORDER_ALREADY_PAID_MESSAGE;
  if (status !== "EN_ATTENTE") return ORDER_NOT_CANCELLABLE_MESSAGE;
  return null;
}

export const canClientCancel = (status: OrderStatus, paymentStatus: PaymentStatus): boolean =>
  clientCancelRefusal(status, paymentStatus) === null;

/** Commande impayée au-delà du délai : à annuler automatiquement (motif EXPIREE). */
export function isOrderExpired(
  order: { status: OrderStatus; paymentStatus: PaymentStatus; createdAt: string },
  now: number,
  hours = ORDER_EXPIRY_HOURS,
): boolean {
  const created = Date.parse(order.createdAt);
  return (
    order.status === "EN_ATTENTE" &&
    order.paymentStatus !== "SUCCES" &&
    Number.isFinite(created) &&
    now - created > hours * 3_600_000
  );
}

/** Libellé du motif (texte libre du client ajouté s'il existe). */
export function cancellationText(reason: CancelReason | undefined, comment?: string): string {
  const label = reason ? CANCEL_REASON_LABELS[reason] : "Annulée";
  return comment ? `${label} : « ${comment} »` : label;
}
