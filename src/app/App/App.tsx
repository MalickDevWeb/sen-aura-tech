"use client";

import { Suspense } from "react";
import { PublicLayout } from "@/shared/layouts/public/PublicLayout";
import { PrivateLayout } from "@/shared/layouts/dashboard/PrivateLayout";
import { AuthModal } from "@/features/auth";
import { SiteNavProvider } from "@/shared/state/SiteNavContext";
import { store } from "@/shared/state/store";
import { SmoothScrollProvider } from "../providers/SmoothScrollProvider";
import { MaintenancePage } from "@/shared/components/MaintenancePage";
import { MaintenanceControlPanel } from "@/features/admin/components/MaintenanceControlPanel";
import { useSystemConfig } from "@/config/system-config";
import { AppErrorBoundary } from "@/shared/components/AppErrorBoundary";
import { DashboardView } from "./lazyPages";
import { PageLoadingFallback } from "./PageLoadingFallback";
import { useCurrencyPreference } from "./useCurrencyPreference";
import { useAppShell } from "./useAppShell";
import { PublicPages } from "./PublicPages";
import { GlobalOverlays } from "./GlobalOverlays";
import { ModulePanelsProvider } from "@/shared/shell";
import { PwaProvider } from "@/shared/pwa";
import { moduleRegistry } from "../modules";
import type { ShowcaseProgramItem } from "@/config/system-config";

/** `initialTab` : page à afficher dès le rendu serveur (fourni par la page Next.js selon l'adresse). */
export default function App({
  initialTab = "home",
  initialProject,
}: {
  initialTab?: string;
  initialProject?: ShowcaseProgramItem;
}) {
  const config = useSystemConfig();
  const { currency, setCurrency } = useCurrencyPreference();
  const a = useAppShell(initialTab, config);
  const { activeTab, setActiveTab, authStaysOnPage, openAuthFromPage, openAuthToDashboard, authChecked } = a;
  const { setIsCartOpen, setIsAiDrawerOpen, isAuthModalOpen, setIsAuthModalOpen } = a;
  const { setIsMaintenanceRoute, showMaintenancePanel, setShowMaintenancePanel } = a;
  const { handleOpenQuoteModal, handleAuthSuccess } = a;

  const isBackoffice = activeTab === "dashboard";

  // --- MAINTENANCE CONTROL PANEL (after admin login from /maintenance_sat) ---
  if (showMaintenancePanel && store.isLoggedIn && store.currentUser.role === "ADMIN") {
    return (
      <MaintenanceControlPanel
        onExitToSite={() => {
          setShowMaintenancePanel(false);
          setIsMaintenanceRoute(false);
          setActiveTab("dashboard");
        }}
      />
    );
  }

  // --- MAINTENANCE MODE INTERCEPTOR ---
  if (config.security.maintenanceMode && (!store.isLoggedIn || store.currentUser.role !== "ADMIN")) {
    return (
      <>
        <MaintenancePage
          message={config.security.maintenanceMessage}
          estimatedDate={config.security.estimatedReopenDate}
          onAdminLogin={() => {
            authStaysOnPage.current = false;
            setIsAuthModalOpen(true);
          }}
        />
        <AuthModal
          isOpen={isAuthModalOpen}
          onClose={() => setIsAuthModalOpen(false)}
          onSuccess={handleAuthSuccess}
          forceLoginOnly={true}
        />
      </>
    );
  }

  return (
    <PwaProvider>
      <SmoothScrollProvider>
        <AppErrorBoundary>
          {/* Contexte global : pages, tableau de bord, panier et fenêtres y ont tous accès */}
          <SiteNavProvider
            value={{
              activeTab,
              navigate: setActiveTab,
              openQuote: handleOpenQuoteModal,
              openCart: () => setIsCartOpen(true),
              openAuth: (opts?: { toDashboard?: boolean }) =>
                opts?.toDashboard ? openAuthToDashboard() : openAuthFromPage(),
              currency,
              setCurrency,
            }}
          >
            {/* Panneaux prêtés entre modules (« Mes documents » dans l'espace client, aperçus de l'accueil mobile) */}
            <ModulePanelsProvider registry={moduleRegistry}>
              {isBackoffice && !authChecked ? (
                <PageLoadingFallback />
              ) : isBackoffice ? (
                <PrivateLayout
                  onNavigateToPublic={() => setActiveTab("home")}
                  currency={currency}
                  setCurrency={setCurrency}
                  onOpenAiDrawer={() => setIsAiDrawerOpen(true)}
                >
                  <Suspense fallback={<PageLoadingFallback />}>
                    <DashboardView
                      currency={currency}
                      onNavigate={(tab) => setActiveTab(tab)}
                      onOpenQuoteModal={() => handleOpenQuoteModal()}
                      onOpenAuthModal={openAuthToDashboard}
                    />
                  </Suspense>
                </PrivateLayout>
              ) : (
                <PublicLayout
                  activeTab={activeTab}
                  setActiveTab={setActiveTab}
                  currency={currency}
                  setCurrency={setCurrency}
                  onOpenCart={() => setIsCartOpen(true)}
                  onOpenQuoteModal={() => handleOpenQuoteModal()}
                  onOpenAiDrawer={() => setIsAiDrawerOpen(true)}
                  onOpenAuthModal={openAuthToDashboard}
                >
                  <Suspense fallback={<PageLoadingFallback />}>
                    <PublicPages
                      activeTab={activeTab}
                      setActiveTab={setActiveTab}
                      config={config}
                      currency={currency}
                      handleOpenQuoteModal={handleOpenQuoteModal}
                      setIsAiDrawerOpen={setIsAiDrawerOpen}
                      initialProject={initialProject}
                    />
                  </Suspense>
                </PublicLayout>
              )}
            </ModulePanelsProvider>

            <GlobalOverlays a={a} config={config} currency={currency} />
          </SiteNavProvider>
        </AppErrorBoundary>
      </SmoothScrollProvider>
    </PwaProvider>
  );
}
