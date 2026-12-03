/**
 * Listes de l'espace client (devis, commandes, réservations, formations, tickets, factures) — données du serveur
 * via useClientData (aucun filtre local par nom ou téléphone : le serveur ne renvoie que les données du compte).
 */
import { useMemo } from "react";
import { sessionActions } from "@/shared/shell";
import { useSiteNav } from "@/shared/state/SiteNavContext";
import { invoiceNumberForOrder } from "../utils/orderInvoice";
import { reloadClientData, useClientData } from "./useClientData";

export const useClientDashboard = () => {
  const data = useClientData();
  const { navigate } = useSiteNav();

  const myInvoices = useMemo(
    () =>
      data.orders.map((o) => ({
        id: invoiceNumberForOrder(o),
        transactionRef: o.id,
        title: `Commande Boutique - ${
          o.items
            ?.map((it) => it.product?.name)
            .filter(Boolean)
            .join(", ") || "Boutique SEN AURA TECH"
        }`,
        amountFCFA: o.totalFCFA,
        paymentMethod: o.paymentMethod ? o.paymentMethod.toUpperCase() : "",
        date: o.createdAt,
        status: o.paymentStatus,
        order: o,
      })),
    [data.orders],
  );

  /** Ambassadeur validé : bascule dans son espace. Sinon : page du programme (simulateur + candidature). */
  const handleSwitchToAmbassador = async () => {
    const switched = await sessionActions.switchProfile("AMBASSADOR");
    if (!switched) navigate("ambassadeur");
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
