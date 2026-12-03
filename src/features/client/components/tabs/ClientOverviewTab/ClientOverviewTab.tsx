import React from "react";
import { FileText, ShoppingBag, GraduationCap, MessageSquare, Sparkles, Plus } from "lucide-react";
import { store } from "@/shared/state/store";
import type { ConfirmConfig } from "@/shared/components/ActionConfirmModal";
import { Button, Card, CardHeader, StatCard, ActivityList, EmptyState } from "@/shared/ui";
import { SeeAllLink } from "@/shared/components/workspace";
import { OverviewGreeting, firstName } from "@/shared/components/workspace/overviewHelpers";
import { useClientActivities } from "./useClientActivities";
import { OverviewSideCards } from "./OverviewSideCards";

interface ClientOverviewTabProps {
  myQuotes: any[];
  myOrders: any[];
  myBookings: any[];
  /** Formations suivies et tickets du compte (API espace client). */
  coursesCount: number;
  ticketsCount: number;
  currency: "FCFA" | "EUR";
  setClientTab: (tab: string) => void;
  onOpenQuoteModal?: () => void;
  setConfirmConfig: (config: ConfirmConfig) => void;
  handleSwitchToAmbassador: () => void;
  onOpenActivationModal?: () => void;
}

export const ClientOverviewTab: React.FC<ClientOverviewTabProps> = ({
  myQuotes,
  myOrders,
  myBookings,
  coursesCount,
  ticketsCount,
  currency,
  setClientTab,
  onOpenQuoteModal,
  handleSwitchToAmbassador,
  onOpenActivationModal,
}) => {
  const user = store.currentUser;

  // Dernières activités réelles : devis, commandes et réservations, du plus récent au plus ancien.
  const activities = useClientActivities(myQuotes, myOrders, myBookings, currency, setClientTab);

  return (
    <div className="space-y-6">
      <OverviewGreeting
        name={firstName(user.fullName)}
        action={
          onOpenQuoteModal && (
            <Button variant="secondary" size="sm" icon={<Plus className="h-4 w-4" />} onClick={onOpenQuoteModal}>
              Demander un devis
            </Button>
          )
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard
          icon={<FileText className="h-5 w-5" />}
          value={myQuotes.length}
          label="Devis"
          tone="navy"
          onClick={() => setClientTab("quotes")}
        />
        <StatCard
          icon={<ShoppingBag className="h-5 w-5" />}
          value={myOrders.length}
          label="Commandes"
          tone="gold"
          onClick={() => setClientTab("orders")}
        />
        <StatCard
          icon={<GraduationCap className="h-5 w-5" />}
          value={coursesCount}
          label="Formations"
          tone="success"
          onClick={() => setClientTab("courses")}
        />
        <StatCard
          icon={<MessageSquare className="h-5 w-5" />}
          value={ticketsCount}
          label="Messages"
          tone="info"
          onClick={() => setClientTab("messages")}
        />
      </div>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-3">
        <Card className="min-w-0 lg:col-span-2">
          <CardHeader
            title="Mes dernières activités"
            action={activities.length > 0 && <SeeAllLink onClick={() => setClientTab("quotes")} />}
          />
          <ActivityList
            items={activities}
            empty={
              <EmptyState
                icon={<Sparkles className="h-5 w-5" />}
                title="Aucune activité pour le moment"
                text="Vos demandes de devis, commandes et réservations apparaîtront ici."
                action={
                  onOpenQuoteModal && (
                    <Button size="sm" onClick={onOpenQuoteModal}>
                      Demander un devis gratuit
                    </Button>
                  )
                }
              />
            }
          />
        </Card>

        <OverviewSideCards
          setClientTab={setClientTab}
          handleSwitchToAmbassador={handleSwitchToAmbassador}
          onOpenActivationModal={onOpenActivationModal}
        />
      </div>
    </div>
  );
};
