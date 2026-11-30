import { useEffect, useState } from "react";
import { store } from "@/shared/state/store";
import { eventBus, EVENTS } from "@/shared/state/event-bus";

/** Nombre d'articles dans le panier, mis à jour à chaque ajout / retrait / commande. */
export function useCartCount() {
  const read = () => store.cart.reduce((n, item) => n + item.quantity, 0);
  const [count, setCount] = useState(0);
  useEffect(() => {
    setCount(read());
    const u1 = eventBus.subscribe(EVENTS.PRODUCT_ADDED_TO_CART, () => setCount(read()));
    const u2 = eventBus.subscribe(EVENTS.ORDER_COMPLETED, () => setCount(read()));
    return () => {
      u1();
      u2();
    };
  }, []);
  return count;
}
