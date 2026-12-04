/**
 * Faux serveur (commerce) : champs d'une commande ajoutés par les maillons v1 — annulation (motif, date, droit
 * d'annuler), parrain retenu (interne, jamais renvoyé), compte client anonymisé.
 */
import { canClientCancel, type CancelReason, type OrderStatus, type PaymentStatus } from "@/domains/commerce";
import { DELETED_ACCOUNT_NAME } from "@/shared/domain";
import type { MockDbData, MockOrder } from "../../db";
import { lineView } from "./product-view";

/** Commande stockée avec ses champs v1 (facultatifs : les commandes de démo plus anciennes ne les ont pas). */
export type StoredOrder = MockOrder & {
  customerPhone?: string;
  updatedAt?: string;
  cancelledAt?: string;
  cancelReason?: CancelReason;
  cancelComment?: string;
  /** Parrain retenu au passage de la commande (instantané figé, interne). */
  referrerCode?: string;
  referrerName?: string;
};

/** Passe la commande à ANNULEE avec son motif (le stock est restitué par l'appelant). */
export function markCancelled(order: StoredOrder, reason: CancelReason, at: string, comment?: string): void {
  order.status = "ANNULEE";
  order.cancelReason = reason;
  order.cancelledAt = at;
  if (comment) order.cancelComment = comment;
  else delete order.cancelComment;
  order.updatedAt = at;
}

/**
 * Compte du client supprimé (anonymisé) : « Compte supprimé », sans téléphone. Le faux serveur retire le compte de
 * la liste (DELETE /api/admin/users/:id) ; le backend garde la ligne avec le nom « Compte supprimé ».
 */
export function clientAccountDeleted(db: MockDbData, order: StoredOrder): boolean {
  if (!order.userId) return false;
  const user = db.users.find((u) => u.id === order.userId);
  return !user || user.fullName === DELETED_ACCOUNT_NAME;
}

/** Forme renvoyée : champs internes retirés, `canCancel` calculé, client anonymisé masqué (si `db` est fourni). */
export function orderView(order: StoredOrder, db?: MockDbData) {
  const { referrerCode: _c, referrerName: _n, ...rest } = order;
  const view = {
    ...rest,
    items: (order.items || []).map(lineView),
    canCancel: canClientCancel((order.status || "EN_ATTENTE") as OrderStatus, order.paymentStatus as PaymentStatus),
  };
  if (db && clientAccountDeleted(db, order)) {
    view.userName = DELETED_ACCOUNT_NAME;
    delete view.customerPhone;
  }
  return view;
}
