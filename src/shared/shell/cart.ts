/**
 * Contrat « panier » : la boutique, l'en-tête et le tiroir du panier le lisent avec `useCart()`
 * et le modifient avec `cartActions`, sans connaître le store.
 */
import { useSyncExternalStore } from "react";
import type { CartItemDTO, OrderDTO, ProductDTO } from "@/services/api/contract/types";
import { store } from "@/shared/state/store";
import { emit, onAny, type AppEventName } from "./events";

export interface CartSnapshot {
  items: CartItemDTO[];
  /** Nombre total d'articles (somme des quantités) */
  count: number;
  totalFCFA: number;
}

const CART_EVENTS: AppEventName[] = [
  "PRODUCT_ADDED_TO_CART",
  "ORDER_COMPLETED",
  "USER_LOGGED_OUT",
  "USER_LOGGED_IN",
  "VIEW_AS_CHANGED",
];
const EMPTY: CartSnapshot = { items: [], count: 0, totalFCFA: 0 };

let snapshot: CartSnapshot | null = null;

function read(): CartSnapshot {
  const items = [...store.cart];
  return {
    items,
    count: items.reduce((n, item) => n + item.quantity, 0),
    totalFCFA: store.getCartTotalFCFA(),
  };
}

/** Lecture ponctuelle, toujours à jour (hors React, gestionnaires d'événements). */
export function getCart(): CartSnapshot {
  return read();
}

/** Version stable pour React : même objet tant que le panier n'a pas changé. */
function cartForReact(): CartSnapshot {
  if (!snapshot) snapshot = read();
  return snapshot;
}

// Toujours à jour, même sans composant abonné (l'abonnement est pris au chargement, avant ceux de React)
onAny(CART_EVENTS, () => {
  snapshot = null;
});

function subscribe(onChange: () => void): () => void {
  return onAny(CART_EVENTS, onChange);
}

/** Panier courant, à jour à chaque ajout / retrait / commande. */
export function useCart(): CartSnapshot {
  return useSyncExternalStore(subscribe, cartForReact, () => EMPTY);
}

export const cartActions = {
  add: (product: ProductDTO, quantity = 1) => store.addToCart(product, quantity),
  remove: (productId: string) => store.removeFromCart(productId),
  clear: () => store.clearCart(),
  /** Commande CONFIRMÉE par le serveur : historique de la session, panier vidé si demandé, événement. */
  orderConfirmed: (order: OrderDTO, { clearCart = false } = {}) => {
    store.orders.unshift(order);
    if (clearCart) store.clearCart();
    emit("ORDER_COMPLETED", order);
  },
};
