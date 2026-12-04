import React from "react";
import { getSession, ModulePanel } from "@/shared/shell";
import { Button } from "@/shared/ui";
import { ConfirmConfig } from "@/shared/components/ActionConfirmModal";
import { useClientDashboard } from "../hooks/useClientDashboard";
import { UserSecurityTab } from "@/features/auth";
import { ClientReviewsTab, PendingReviewsCard } from "@/features/reviews";
import { useMyEnrollments } from "@/features/academy";

import { ClientOverviewTab } from "./tabs/ClientOverviewTab";
import { ClientQuotesTab } from "./tabs/ClientQuotesTab";
import { ClientOrdersTab } from "./tabs/ClientOrdersTab";
import { ClientBookingsTab } from "./tabs/ClientBookingsTab";
import { ClientCoursesTab } from "./tabs/ClientCoursesTab";
import { ClientMessagesTab } from "./tabs/ClientMessagesTab";
import { ClientPaymentsTab } from "./tabs/ClientPaymentsTab";

interface ClientDashboardProps {
  clientTab: string;
  setClientTab: (tab: string) => void;
  currency: "FCFA" | "EUR";
  onNavigate?: (tab: string) => void;
  onOpenQuoteModal?: () => void;
  setConfirmConfig: (config: ConfirmConfig) => void;
  setAdminQuotes: React.Dispatch<React.SetStateAction<any[]>>;
  onOpenActivationModal?: () => void;
}

export const ClientDashboard: React.FC<ClientDashboardProps> = ({
  clientTab,
  setClientTab,
  currency,
  onNavigate,
  onOpenQuoteModal,
  setConfirmConfig,
  setAdminQuotes,
  onOpenActivationModal,
}) => {
  // Formations suivies : source unique de l'Academy (GET /api/courses/my-enrollments).
  const { enrollments, loading: enrollmentsLoading } = useMyEnrollments();
  // Données du compte connecté, servies par l'API de l'espace client (clientApi).
  const { myQuotes, myOrders, myBookings, myTickets, loading, error, reload, handleSwitchToAmbassador } =
    useClientDashboard();

  return (
    // Le menu de l'espace est rendu par le DashboardLayout partagé (config/menus.ts).
    // Mobile : « Votre avis compte » passe sous le tableau de bord (maquettes) ; ordinateur : en tête, inchangé
    <div className="flex w-full min-w-0 flex-col lg:block">
      {clientTab === "overview" && (
        <div className="order-last mt-6 lg:order-none lg:mt-0">
          <PendingReviewsCard onSeeAll={() => setClientTab("reviews")} />
        </div>
      )}

      {clientTab === "overview" && (
        <ClientOverviewTab
          myQuotes={myQuotes}
          myOrders={myOrders}
          myBookings={myBookings}
          coursesCount={enrollments.length}
          ticketsCount={myTickets.length}
          currency={currency}
          setClientTab={setClientTab}
          onOpenQuoteModal={onOpenQuoteModal}
          setConfirmConfig={setConfirmConfig}
          handleSwitchToAmbassador={handleSwitchToAmbassador}
          onOpenActivationModal={onOpenActivationModal}
        />
      )}

      {clientTab === "quotes" && (
        <ClientQuotesTab
          myQuotes={myQuotes}
          loading={loading}
          onOpenQuoteModal={onOpenQuoteModal}
          setAdminQuotes={setAdminQuotes}
        />
      )}

      {clientTab === "orders" && (
        <ClientOrdersTab
          myOrders={myOrders}
          onNavigate={onNavigate}
          onRefresh={reload}
          refreshing={loading}
          syncError={error}
        />
      )}

      {clientTab === "bookings" && (
        <ClientBookingsTab myBookings={myBookings} loading={loading} onNavigate={onNavigate} />
      )}

      {clientTab === "courses" && (
        <ClientCoursesTab count={enrollments.length} loading={enrollmentsLoading} onNavigate={onNavigate} />
      )}

      {clientTab === "invoices" && (
        // Panneau prêté par le module « documents » (registre des modules, sans import direct)
        <ModulePanel
          id="documents.mes-documents"
          emptyAction={
            onNavigate && (
              <Button size="sm" variant="outline" onClick={() => onNavigate("boutique")}>
                Parcourir la boutique
              </Button>
            )
          }
        />
      )}

      {clientTab === "payments" && <ClientPaymentsTab />}

      {clientTab === "messages" && <ClientMessagesTab tickets={myTickets} loading={loading} onTicketCreated={reload} />}

      {clientTab === "reviews" && <ClientReviewsTab />}

      {clientTab === "security" && (
        <UserSecurityTab user={{ fullName: getSession().user.fullName, phone: getSession().user.phone }} />
      )}
    </div>
  );
};
