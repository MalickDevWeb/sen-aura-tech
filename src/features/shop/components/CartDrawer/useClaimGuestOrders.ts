import { useEffect } from "react";
import { alertInfo, emit, getSession, on } from "@/shared/shell";
import { claimPendingOrders, pendingOrderClaims } from "../../services/order.service";

/**
 * Connexion (ou création de compte, ou session restaurée) : les commandes passées sans compte dans ce navigateur
 * passent dans l'espace du client. Monté avec le panier, présent sur tout le site.
 */
export function useClaimGuestOrders() {
  useEffect(() => {
    const claim = async () => {
      if (!getSession().isLoggedIn || getSession().readOnly || pendingOrderClaims.list().length === 0) return;
      const numeros = await claimPendingOrders();
      if (numeros.length === 0) return;
      emit("ORDER_COMPLETED", { orderId: numeros[0] });
      void alertInfo({
        type: "success",
        title: numeros.length > 1 ? "Vos commandes sont dans votre espace" : "Votre commande est dans votre espace",
        message: `${numeros.join(", ")} : suivez la préparation et la livraison dans votre espace client, rubrique « Mes commandes ».`,
        confirmText: "Compris",
      });
    };
    void claim();
    return on("USER_LOGGED_IN", () => void claim());
  }, []);
}
