import React from "react";
import { HomePage } from "@/features/home";
import type { PoleType } from "@/services/api/contracts";
import type { ShowcaseProgramItem } from "@/config/system-config";
import { TAB_MODULES, isModuleOn, type useSystemConfig } from "@/config/system-config";
import { ServiceClosedPage } from "@/shared/components/ServiceClosedPage";
import { NotFoundPage } from "@/shared/components/NotFoundPage";
import { getSession, lazyPage } from "@/shared/shell";
import { moduleRegistry } from "../modules";

interface PublicPagesProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  config: ReturnType<typeof useSystemConfig>;
  currency: "FCFA" | "EUR";
  handleOpenQuoteModal: (pole?: PoleType, title?: string) => void;
  setIsAiDrawerOpen: (open: boolean) => void;
  initialProject?: ShowcaseProgramItem;
}

/**
 * Pages publiques : la page de l'onglet actif est fournie par le REGISTRE des modules (app/modules), chargée à
 * la demande. L'accueil reste dans le paquet initial (première page affichée, rendue par le serveur).
 * Service fermé par l'administration (Pilotage du site) : page d'information ; l'admin garde l'accès.
 */
export const PublicPages: React.FC<PublicPagesProps> = ({
  activeTab,
  setActiveTab,
  config,
  currency,
  handleOpenQuoteModal,
  setIsAiDrawerOpen,
  initialProject,
}) => {
  const session = getSession();
  const isAdmin = session.isLoggedIn && session.user.role === "ADMIN";
  const open = moduleRegistry.isOpen(activeTab, (key) => isModuleOn(config, key));

  if (!open && !isAdmin) {
    const moduleKey = TAB_MODULES[activeTab];
    return (
      <ServiceClosedPage
        message={moduleKey ? config.modulePages?.[moduleKey]?.closedMessage : undefined}
        onNavigateHome={() => setActiveTab("home")}
        onContact={() => setActiveTab("contact")}
      />
    );
  }

  const closedBanner = !open && (
    <ServiceClosedPage
      adminPreview
      onNavigateHome={() => setActiveTab("home")}
      onContact={() => setActiveTab("contact")}
    />
  );

  if (activeTab === "home") {
    return (
      <>
        {closedBanner}
        <HomePage
          onNavigate={(tab) => setActiveTab(tab)}
          onOpenQuoteModal={handleOpenQuoteModal}
          onOpenAiDrawer={() => setIsAiDrawerOpen(true)}
          currency={currency}
        />
      </>
    );
  }

  const page = moduleRegistry.pageForTab(activeTab);
  if (!page) return <NotFoundPage onNavigateHome={() => setActiveTab("home")} />;
  const Page = lazyPage(page.load) as React.ComponentType<{ initialProject?: ShowcaseProgramItem }>;
  if (activeTab === "projects" && initialProject) {
    return (
      <>
        {closedBanner}
        <Page initialProject={initialProject} />
      </>
    );
  }
  return (
    <>
      {closedBanner}
      <Page />
    </>
  );
};
