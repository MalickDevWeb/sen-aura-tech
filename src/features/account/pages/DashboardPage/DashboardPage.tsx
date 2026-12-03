import React, { useState } from "react";
import { getSession, sessionActions } from "@/shared/shell";
import { AmbassadorDashboardPage } from "@/features/ambassadors";
import { ProStatusBanner } from "../../components/ProStatusBanner";
import { ProfileSwitcher } from "../../components/ProfileSwitcher";
import { CurrencyToggle, AiAssistantButton } from "../../components/DashboardTopbarActions";
import { DashboardLayout } from "@/shared/layouts/dashboard/DashboardLayout";
import { usePrivateShell } from "@/shared/layouts/dashboard/PrivateShellContext";
import { CURRENCY_SWITCH_ENABLED } from "@/shared/state/SiteNavContext";
import { setPartnerSpace, usePartnerSpace } from "@/shared/state/partner-space";
import { useClientDashboard } from "@/features/client";
import { useMyEnrollments } from "@/features/academy";
import { DisconnectedState } from "../../components/DisconnectedState";
import { AccountTabGate } from "../../components/AccountSettings/AccountTabGate";

import { useDashboardAuth } from "../../hooks/useDashboardAuth";
import { useDashboardProAccess } from "../../hooks/useDashboardProAccess";
import { useDashboardTabs } from "../../hooks/useDashboardTabs";
import { usePartnerAccess } from "../../hooks/usePartnerAccess";
import type { PartnerSection } from "@/features/partners";
import { useDashboardData } from "../../hooks/useDashboardData";
import { ROLE_DESCRIPTIONS } from "../../constants/dashboard.constants";
import { useDashboardPageState } from "./useDashboardPageState";
import { buildDashboardMenu, createSelectHandler } from "./dashboardMenu";
import { ProRoleDashboards } from "./ProRoleDashboards";
import { AdminDashboardSection } from "./AdminDashboardSection";
import { DashboardModals } from "./DashboardModals";
import { ClientSpaceSections } from "./ClientSpaceSections";

interface DashboardPageProps {
  currency: "FCFA" | "EUR";
  onNavigate?: (tab: string) => void;
  onOpenQuoteModal?: () => void;
  onOpenAuthModal?: () => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  currency,
  onNavigate,
  onOpenQuoteModal,
  onOpenAuthModal,
}) => {
  const {
    role,
    isLoggedIn,
    mobileDrawerOpen,
    setMobileDrawerOpen,
    isActivationModalOpen,
    setIsActivationModalOpen,
    activationInitialProfile,
    handleOpenActivationModal,
  } = useDashboardAuth();
  const shell = usePrivateShell();
  const { proBannerState, isRoleActive, setProRoleActivations } = useDashboardProAccess(role);
  const tabs = useDashboardTabs(role);
  const isPartner = usePartnerAccess(getSession().user.id, isLoggedIn);
  // Espace Partenaire : choisi dans le sélecteur d'espace (compte Client relié à une fiche partenaire)
  const partnerSpaceOn = usePartnerSpace();
  const inPartnerSpace = role === "CLIENT" && isPartner && partnerSpaceOn;
  const [partnerTab, setPartnerTab] = useState<PartnerSection | "security">("overview");
  const data = useDashboardData(role);
  const client = useClientDashboard();
  const myEnrollments = useMyEnrollments();

  const s = useDashboardPageState();

  if (!isLoggedIn) {
    return <DisconnectedState onOpenAuthModal={onOpenAuthModal} onNavigate={onNavigate} />;
  }

  const goToPublic = shell?.onNavigateToPublic ?? (() => onNavigate?.("home"));

  const { menu, activeTab, setActiveTab, menuItems, secondaryItems } = buildDashboardMenu({
    role,
    inPartnerSpace,
    isPartner,
    partnerTab,
    setPartnerTab,
    tabs,
    client,
    myEnrollments,
    data,
    s,
  });

  const handleLogout = () => {
    setPartnerSpace(false);
    sessionActions.logout();
    goToPublic();
  };
  const handleSelect = createSelectHandler({
    role,
    handleOpenActivationModal,
    onNavigate,
    setPartnerTab,
    setActiveTab,
  });

  const currencyToggle =
    shell && CURRENCY_SWITCH_ENABLED ? (
      <CurrencyToggle currency={shell.currency} setCurrency={shell.setCurrency} />
    ) : null;

  return (
    <DashboardLayout
      user={{
        name: getSession().user.fullName || "Utilisateur",
        avatarUrl: getSession().user.avatar,
        roleLabel: menu.roleLabel,
      }}
      spaceLabel={menu.spaceLabel}
      menu={menuItems}
      secondaryMenu={secondaryItems}
      mobileTabs={menu.mobileTabs}
      activeId={activeTab}
      onSelect={handleSelect}
      onLogout={handleLogout}
      onNavigateToPublic={goToPublic}
      mobileOpen={mobileDrawerOpen}
      onMobileOpenChange={setMobileDrawerOpen}
      topbarActions={
        <>
          <div className="w-60">
            <ProfileSwitcher
              onOpenActivationModal={handleOpenActivationModal}
              compact
              align="right"
              partnerAvailable={isPartner}
              onOpenPartner={() => handleSelect("action:partner")}
            />
          </div>
          {currencyToggle}
          {shell && <AiAssistantButton onClick={shell.onOpenAiDrawer} />}
        </>
      }
      drawerExtra={
        <div className="space-y-3">
          <ProfileSwitcher
            onOpenActivationModal={handleOpenActivationModal}
            compact={false}
            partnerAvailable={isPartner}
            onOpenPartner={() => handleSelect("action:partner")}
          />
          {currencyToggle}
        </div>
      }
    >
      <ProStatusBanner
        role={role}
        proBannerState={proBannerState}
        roleTitle={ROLE_DESCRIPTIONS[role]?.title || role}
        setConfirmConfig={s.setConfirmConfig}
      />

      <AccountTabGate activeTab={activeTab}>
        <ClientSpaceSections
          role={role}
          inPartnerSpace={inPartnerSpace}
          partnerTab={partnerTab}
          setPartnerTab={setPartnerTab}
          tabs={tabs}
          s={s}
          currency={currency}
          onNavigate={onNavigate}
          onOpenQuoteModal={onOpenQuoteModal}
          handleOpenActivationModal={handleOpenActivationModal}
        />

        <ProRoleDashboards
          role={role}
          activeTab={activeTab}
          isRoleActive={isRoleActive}
          tabs={tabs}
          data={data}
          s={s}
          currency={currency}
          onNavigate={onNavigate}
        />

        {role === "ADMIN" && (
          <AdminDashboardSection
            tabs={tabs}
            data={data}
            s={s}
            currency={currency}
            onNavigate={onNavigate}
            onOpenAuthModal={onOpenAuthModal}
            isRoleActive={isRoleActive}
            setProRoleActivations={setProRoleActivations}
          />
        )}

        {role === "AMBASSADOR" && (
          <AmbassadorDashboardPage
            currency={currency}
            activeTab={tabs.ambassadorTab as any}
            setActiveTab={tabs.setAmbassadorTab}
            onNavigateToPublic={() => onNavigate?.("ambassadeur")}
          />
        )}
      </AccountTabGate>

      <DashboardModals
        s={s}
        currency={currency}
        isActivationModalOpen={isActivationModalOpen}
        setIsActivationModalOpen={setIsActivationModalOpen}
        activationInitialProfile={activationInitialProfile}
      />
    </DashboardLayout>
  );
};
