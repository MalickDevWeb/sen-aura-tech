/**
 * Listes de l'espace client (devis, commandes, réservations, formations, tickets, factures) — données du serveur
 * via useClientData (aucun filtre local par nom ou téléphone : le serveur ne renvoie que les données du compte).
 */
import { useMemo } from "react";
import { store } from "@/shared/state/store";
import { invoiceNumberForOrder } from "../utils/orderInvoice";
import { reloadClientData, useClientData } from "./useClientData";

export const useClientDashboard = () => {
  const data = useClientData();

  const myInvoices = useMemo(
    () =>
      data.orders.map((o) => ({
        id: invoiceNumberForOrder(o),
        transactionRef: o.id,
        title: `Commande Boutique - ${o.items?.map((it) => it.product?.name).filter(Boolean).join(", ") || "Boutique SEN AURA TECH"}`,
        amountFCFA: o.totalFCFA,
        paymentMethod: o.paymentMethod ? o.paymentMethod.toUpperCase() : "",
        date: o.createdAt,
        status: o.paymentStatus,
        order: o,
      })),
    [data.orders]
  );

  const handleSwitchToAmbassador = () => {
    store.switchRole("AMBASSADOR");
  };

  return {
    myQuotes: data.quotes,
    myOrders: data.orders,
    myBookings: data.bookings,
    myTickets: data.tickets,
    myInvoices,
    loading: data.loading,
    loaded: data.loaded,
    error: data.error,
    reload: reloadClientData,
    handleSwitchToAmbassador,
  };
};
