import React from "react";
import { HomePage } from "@/features/home";
import type { PoleType } from "@/services/api/contracts";
import { store } from "@/shared/state/store";
import { isTabOpen, type useSystemConfig } from "@/config/system-config";
import { ServiceClosedPage } from "@/shared/components/ServiceClosedPage";
import { NotFoundPage } from "@/shared/components/NotFoundPage";
import {
  AboutPage,
  AcademyView,
  AmbassadorPublicPage,
  BoutiqueView,
  CofounderProfilePage,
  ConseilPage,
  ContactPage,
  InfrastructuresTechniquesPage,
  LegalPage,
  MarketplaceView,
  PartnersEcosystemPage,
  ServicesOverviewPage,
  SolutionsNumeriquesPage,
  UneSemaineUneSolutionSection,
} from "./lazyPages";

interface PublicPagesProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  config: ReturnType<typeof useSystemConfig>;
  currency: "FCFA" | "EUR";
  handleOpenQuoteModal: (pole?: PoleType, title?: string) => void;
  setIsAiDrawerOpen: (open: boolean) => void;
  setIsCartOpen: (open: boolean) => void;
}

/** Pages publiques selon l'onglet actif (ou page « service fermé »). */
export const PublicPages: React.FC<PublicPagesProps> = ({
  activeTab,
  setActiveTab,
  config,
  currency,
  handleOpenQuoteModal,
  setIsAiDrawerOpen,
  setIsCartOpen,
}) => (
  <>
    {/* Service fermé par l'administration (Pilotage du site) : page d'information ; l'admin garde l'accès */}
    {!isTabOpen(config, activeTab) &&
      (store.isLoggedIn && store.currentUser.role === "ADMIN" ? (
        <ServiceClosedPage
          adminPreview
          onNavigateHome={() => setActiveTab("home")}
          onContact={() => setActiveTab("contact")}
        />
      ) : (
        <ServiceClosedPage onNavigateHome={() => setActiveTab("home")} onContact={() => setActiveTab("contact")} />
      ))}
    {(isTabOpen(config, activeTab) || (store.isLoggedIn && store.currentUser.role === "ADMIN")) && (
      <>
        {activeTab === "home" && (
          <HomePage
            onNavigate={(tab) => setActiveTab(tab)}
            onOpenQuoteModal={handleOpenQuoteModal}
            onOpenAiDrawer={() => setIsAiDrawerOpen(true)}
            currency={currency}
          />
        )}

        {activeTab === "services" && <ServicesOverviewPage />}
        {activeTab === "a_propos" && <AboutPage />}
        {activeTab === "contact" && <ContactPage />}

        {(activeTab === "mentions_legales" ||
          activeTab === "confidentialite" ||
          activeTab === "conditions_generales") && <LegalPage kind={activeTab} />}

        {activeTab === "solutions_numeriques" && (
          <SolutionsNumeriquesPage onOpenQuoteModal={handleOpenQuoteModal} currency={currency} />
        )}

        {activeTab === "infrastructures_techniques" && (
          <InfrastructuresTechniquesPage onOpenQuoteModal={handleOpenQuoteModal} currency={currency} />
        )}

        {activeTab === "conseil" && <ConseilPage onOpenQuoteModal={handleOpenQuoteModal} currency={currency} />}

        {activeTab === "academy" && <AcademyView currency={currency} />}

        {activeTab === "marketplace" && <MarketplaceView currency={currency} />}

        {activeTab === "boutique" && <BoutiqueView onOpenCart={() => setIsCartOpen(true)} currency={currency} />}

        {activeTab === "ecosystem" && (
          <PartnersEcosystemPage currency={currency} onOpenQuoteModal={handleOpenQuoteModal} />
        )}

        {activeTab === "cofondateur" && <CofounderProfilePage />}

        {activeTab === "ambassadeur" && (
          <AmbassadorPublicPage
            currency={currency}
            onNavigateToDashboard={() => setActiveTab("dashboard")}
            onOpenQuoteModal={handleOpenQuoteModal}
          />
        )}

        {activeTab === "une_semaine_une_solution" && (
          <UneSemaineUneSolutionSection
            onNavigate={(tab) => setActiveTab(tab)}
            onOpenQuoteModal={handleOpenQuoteModal}
          />
        )}

        {activeTab === "404" && <NotFoundPage onNavigateHome={() => setActiveTab("home")} />}
      </>
    )}
  </>
);
