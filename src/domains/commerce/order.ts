/**
 * Domaine COMMERCE — règles d'une commande (boutique multi-vendeurs).
 * Fonctions pures : utilisées par les écrans (vendeur, admin, client), par le faux serveur du mode démo,
 * et à reprendre telles quelles dans le futur commerce-service.
 */
import { defineLifecycle, fcfa, sumFcfa, type Fcfa } from "@/shared/domain";

/* ---------------- Statuts ---------------- */

export type OrderStatus = "EN_ATTENTE" | "EN_PREPARATION" | "EXPEDIEE" | "LIVREE" | "ANNULEE";
export type PaymentStatus = "EN_ATTENTE" | "SUCCES" | "ECHEC";

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  EN_ATTENTE: "En attente",
  EN_PREPARATION: "En préparation",
  EXPEDIEE: "Expédiée",
  LIVREE: "Livrée",
  ANNULEE: "Annulée",
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  EN_ATTENTE: "Paiement en attente",
  SUCCES: "Payée",
  ECHEC: "Paiement échoué",
};

/**
 * Cycle d'une commande : EN_ATTENTE → EN_PREPARATION → EXPEDIEE → LIVREE.
 * Annulation possible tant que la commande n'est pas expédiée (le stock est alors restitué).
 * LIVREE et ANNULEE sont définitifs. Retour « en attente » permis depuis « en préparation » (correction).
 */
export const orderLifecycle = defineLifecycle<OrderStatus>({
  EN_ATTENTE: ["EN_PREPARATION", "EXPEDIEE", "LIVREE", "ANNULEE"],
  EN_PREPARATION: ["EN_ATTENTE", "EXPEDIEE", "LIVREE", "ANNULEE"],
  EXPEDIEE: ["LIVREE"],
  LIVREE: [],
  ANNULEE: [],
});

/**
 * Paiement (Wave / Orange Money réglés hors site) : jamais « payé » à la création ; seul l'admin confirme.
 * Un paiement échoué peut être confirmé ensuite (nouvel essai du client).
 */
export const paymentLifecycle = defineLifecycle<PaymentStatus>({
  EN_ATTENTE: ["SUCCES", "ECHEC"],
  ECHEC: ["SUCCES", "EN_ATTENTE"],
  SUCCES: [],
});

/** Vérifie un changement de statut de commande : `null` si permis, sinon le message à afficher. */
export function checkOrderStatusChange(current: OrderStatus, next: OrderStatus): string | null {
  if (current === "EXPEDIEE" && next === "ANNULEE") return "Une commande déjà expédiée ne peut plus être annulée.";
  if (orderLifecycle.isFinal(current) && current !== next) {
    return `Cette commande est déjà ${current === "LIVREE" ? "livrée" : "annulée"} : son statut ne peut plus changer.`;
  }
  return orderLifecycle.check(current, next, ORDER_STATUS_LABELS);
}

/** Le stock doit-il être restitué ? (passage à « annulée » depuis un statut non annulé) */
export function restocksOnChange(current: OrderStatus, next: OrderStatus): boolean {
  return next === "ANNULEE" && current !== "ANNULEE";
}

/* ---------------- Commande multi-vendeurs ---------------- */

/** Ce dont les règles ont besoin d'une ligne (structure minimale, quel que soit le DTO). */
export interface OrderLineLike {
  vendorId: string;
  quantity: number;
  unitPriceFCFA: number;
}

export interface VendorShare {
  /** Index des lignes du vendeur dans la commande */
  lineIndexes: number[];
  /** Somme des lignes du vendeur */
  subtotalFCFA: Fcfa;
  /** Nombre d'unités du vendeur */
  itemsCount: number;
  /** La commande contient aussi des articles d'autres vendeurs */
  isShared: boolean;
}

/** Part d'un vendeur dans une commande (null s'il n'a aucune ligne) : il ne voit que ses lignes et son sous-total. */
export function vendorShare(lines: readonly OrderLineLike[], vendorId: string): VendorShare | null {
  const lineIndexes = lines.map((l, i) => (l.vendorId === vendorId ? i : -1)).filter((i) => i >= 0);
  if (!lineIndexes.length) return null;
  const own = lineIndexes.map((i) => lines[i]);
  return {
    lineIndexes,
    subtotalFCFA: sumFcfa(own.map((l) => fcfa(l.unitPriceFCFA) * Math.max(0, Math.floor(l.quantity)))),
    itemsCount: own.reduce((s, l) => s + Math.max(0, Math.floor(l.quantity)), 0),
    isShared: lines.some((l) => l.vendorId !== vendorId),
  };
}

/** Vendeurs distincts d'une commande. */
export function vendorsOf(lines: readonly OrderLineLike[]): string[] {
  return [...new Set(lines.map((l) => l.vendorId))];
}

/**
 * Un vendeur peut-il changer le statut ? Non si la commande est partagée (statut géré par SEN AURA TECH)
 * ou définitive.
 */
export function vendorCanUpdateStatus(status: OrderStatus, isShared: boolean): boolean {
  return !isShared && !orderLifecycle.isFinal(status);
}

export const SHARED_ORDER_MESSAGE =
  "Cette commande contient aussi des articles d'autres boutiques : son statut est géré par SEN AURA TECH. Signalez l'expédition de vos articles à l'équipe.";

/** Statuts qu'un vendeur peut choisir depuis le statut actuel (pour n'afficher que les actions possibles). */
export function vendorNextStatuses(status: OrderStatus, isShared: boolean): OrderStatus[] {
  if (!vendorCanUpdateStatus(status, isShared)) return [];
  return orderLifecycle.next(status).filter((s) => checkOrderStatusChange(status, s) === null);
}
