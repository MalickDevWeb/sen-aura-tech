import React from "react";
import { store } from "@/shared/state/store";
import type { UserRole } from "@/services/api/contracts";
import { ClientDashboard } from "@/features/client";
import { UserSecurityTab } from "@/features/auth";
import { PartnerSpacePanel, type PartnerSection } from "@/features/partners";
import type { DashboardPageState } from "./useDashboardPageState";
import type { DashboardTabs } from "./types";

interface ClientSpaceSectionsProps {
  role: UserRole;
  inPartnerSpace: boolean;
  partnerTab: PartnerSection | "security";
  setPartnerTab: (t: PartnerSection | "security") => void;
  tabs: DashboardTabs;
  s: DashboardPageState;
  currency: "FCFA" | "EUR";
  onNavigate?: (tab: string) => void;
  onOpenQuoteModal?: () => void;
  handleOpenActivationModal: () => void;
}

/** Espace Partenaire (compte Client relié à une fiche partenaire) ou espace Client. */
export const ClientSpaceSections: React.FC<ClientSpaceSectionsProps> = ({
  role,
  inPartnerSpace,
  partnerTab,
  setPartnerTab,
  tabs,
  s,
  currency,
  onNavigate,
  onOpenQuoteModal,
  handleOpenActivationModal,
}) => {
  const { setConfirmConfig, setAdminQuotes } = s;
  return (
    <>
      {inPartnerSpace &&
        (partnerTab === "security" ? (
          <UserSecurityTab user={{ fullName: store.currentUser.fullName, phone: store.currentUser.phone }} />
        ) : (
          <PartnerSpacePanel section={partnerTab} onNavigate={setPartnerTab} />
        ))}

      {role === "CLIENT" && !inPartnerSpace && (
        <ClientDashboard
          clientTab={tabs.clientTab}
          setClientTab={tabs.setClientTab}
          currency={currency}
          onNavigate={onNavigate}
          onOpenQuoteModal={onOpenQuoteModal}
          setConfirmConfig={setConfirmConfig}
          setAdminQuotes={setAdminQuotes}
          onOpenActivationModal={() => handleOpenActivationModal()}
        />
      )}
    </>
  );
};
