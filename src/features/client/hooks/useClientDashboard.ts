/**
 * Listes de l'espace client (devis, commandes, réservations, formations, tickets ; les factures : module documents) — données du serveur
 * via useClientData (aucun filtre local par nom ou téléphone : le serveur ne renvoie que les données du compte).
 */
import { sessionActions } from "@/shared/shell";
import { useSiteNav } from "@/shared/state/SiteNavContext";
import { reloadClientData, useClientData } from "./useClientData";

export const useClientDashboard = () => {
  const data = useClientData();
  const { navigate } = useSiteNav();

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
    loading: data.loading,
    loaded: data.loaded,
    error: data.error,
    reload: reloadClientData,
    handleSwitchToAmbassador,
  };
};
