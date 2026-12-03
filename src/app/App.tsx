"use client";

import React, { useState, useEffect, useRef, Suspense, lazy } from "react";
import { PublicLayout } from "@/shared/layouts/public/PublicLayout";
import { PrivateLayout } from "@/shared/layouts/dashboard/PrivateLayout";
import { CartDrawer } from "@/features/shop/components/CartDrawer";
import { QuoteModal, finalizeQuoteDraft } from "@/features/quotes";
import { AIAssistantDrawer } from "@/features/ai-assistant";
import { AuthModal } from "@/features/auth";
import { CertificateHost, OfficialInvoiceModal, InvoiceData, QuoteDocumentHost } from "@/features/documents";

// Eager load HomePage for lightning-fast initial load
import { HomePage } from "@/features/home";

// Lazy load secondary views to keep initial bundle tiny and scrolling buttery smooth
const SolutionsNumeriquesPage = lazy(() =>
  import("@/features/services").then((m) => ({
    default: m.SolutionsNumeriquesPage,
  })),
);
const InfrastructuresTechniquesPage = lazy(() =>
  import("@/features/services").then((m) => ({
    default: m.InfrastructuresTechniquesPage,
  })),
);
const ConseilPage = lazy(() => import("@/features/services").then((m) => ({ default: m.ConseilPage })));
const AcademyView = lazy(() => import("@/features/academy").then((m) => ({ default: m.AcademyView })));
const MarketplaceView = lazy(() => import("@/features/marketplace").then((m) => ({ default: m.MarketplaceView })));
const BoutiqueView = lazy(() => import("@/features/shop").then((m) => ({ default: m.BoutiqueView })));
const DashboardView = lazy(() => import("@/features/account").then((m) => ({ default: m.DashboardView })));
const PartnersEcosystemPage = lazy(() =>
  import("@/features/partners").then((m) => ({
    default: m.PartnersEcosystemPage,
  })),
);
const CofounderProfilePage = lazy(() =>
  import("@/features/partners").then((m) => ({ default: m.CofounderProfilePage })),
);
const AmbassadorDashboardView = lazy(() =>
  import("@/features/ambassadors").then((m) => ({ default: m.AmbassadorDashboardPage })),
);
const AmbassadorPublicPage = lazy(() =>
  import("@/features/ambassadors").then((m) => ({
    default: m.AmbassadorPublicPage,
  })),
);
const UneSemaineUneSolutionSection = lazy(() =>
  import("@/features/weekly-apps").then((m) => ({
    default: m.UneSemaineUneSolutionSection,
  })),
);

const ServicesOverviewPage = lazy(() =>
  import("@/features/services").then((m) => ({ default: m.ServicesOverviewPage })),
);
const AboutPage = lazy(() => import("@/features/about").then((m) => ({ default: m.AboutPage })));
const LegalPage = lazy(() => import("@/features/legal").then((m) => ({ default: m.LegalPage })));
const ContactPage = lazy(() => import("@/features/contact").then((m) => ({ default: m.ContactPage })));

import { eventBus, EVENTS } from "@/shared/state/event-bus";
import { SiteNavProvider } from "@/shared/state/SiteNavContext";
import { legacyTabFromUrl, tabFromUrl } from "./router/tabs";
import { pathForTab } from "@/shared/routes";

const CURRENCY_STORAGE_KEY = "sat-currency";
import { store } from "@/shared/state/store";
import { PoleType } from "@/services/api/contracts";
import { SmoothScrollProvider } from "./providers/SmoothScrollProvider";
import { MaintenancePage } from "@/shared/components/MaintenancePage";
import { MaintenanceControlPanel } from "@/features/admin/components/MaintenanceControlPanel";
import { hydrateSystemConfigFromServer, isModuleOn, isTabOpen, useSystemConfig } from "@/config/system-config";
import { CURRENCY_SWITCH_ENABLED } from "@/shared/state/SiteNavContext";
import { ServiceClosedPage } from "@/shared/components/ServiceClosedPage";
import { NotFoundPage } from "@/shared/components/NotFoundPage";
import { AppErrorBoundary } from "@/shared/components/AppErrorBoundary";

// Ultra-fast smooth loading fallback with zero layout shift
const PageLoadingFallback = () => (
  <div className="min-h-[60vh] flex flex-col items-center justify-center p-8 space-y-4">
    <div className="w-8 h-8 border-2 border-navy-100 border-t-gold-500 rounded-full animate-spin" />
    <p className="text-xs text-ink-500 font-medium">Chargement…</p>
  </div>
);

/** `initialTab` : page à afficher dès le rendu serveur (fourni par la page Next.js selon l'adresse). */
export default function App({ initialTab = "home" }: { initialTab?: string }) {
  const config = useSystemConfig();
  const [activeTab, setActiveTab] = useState<string>(initialTab);
  const [currency, setCurrencyState] = useState<"FCFA" | "EUR">("FCFA");
  // Devise choisie conservée après rechargement (lue après le montage : pas d'écart avec le rendu serveur)
  useEffect(() => {
    try {
      if (CURRENCY_SWITCH_ENABLED && window.localStorage.getItem(CURRENCY_STORAGE_KEY) === "EUR")
        setCurrencyState("EUR");
    } catch {
      /* stockage indisponible */
    }
  }, []);
  const setCurrency = (c: "FCFA" | "EUR") => {
    setCurrencyState(c);
    try {
      window.localStorage.setItem(CURRENCY_STORAGE_KEY, c);
    } catch {
      /* stockage indisponible */
    }
  };

  /**
   * Connexion demandée depuis une page (réservation, panier, Academy…) : après la connexion on RESTE sur la page
   * pour terminer l'action. Depuis « Espace client » (en-tête, tableau de bord) : on va au tableau de bord.
   */
  const authStaysOnPage = useRef(false);
  const openAuthFromPage = () => {
    authStaysOnPage.current = true;
    setIsAuthModalOpen(true);
  };
  const openAuthToDashboard = () => {
    authStaysOnPage.current = false;
    setIsAuthModalOpen(true);
  };

  // Scroll to top immediately on tab switch for pristine fluidity
  useEffect(() => {
    if (typeof (window as any).__scrollToTop === "function") {
      (window as any).__scrollToTop();
    } else {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    }
  }, [activeTab]);

  // URL ↔ onglet : bouton « retour » du navigateur et liens partageables (?tab=...)
  // Session : restaurée depuis le cookie httpOnly au démarrage (voir store.restoreSession)
  const [authChecked, setAuthChecked] = useState(false);
  useEffect(() => {
    void store.restoreSession().finally(() => setAuthChecked(true));
    void hydrateSystemConfigFromServer(); // réglages admin (maintenance, textes…) pour tous les visiteurs
  }, []);

  const urlReady = useRef(false); // l'URL initiale doit être lue avant d'être réécrite
  useEffect(() => {
    if (!urlReady.current) return;
    if (tabFromUrl() !== activeTab && activeTab !== "404") {
      window.history.pushState({}, "", pathForTab(activeTab));
    }
  }, [activeTab]);
  useEffect(() => {
    const onPop = () => setActiveTab(tabFromUrl());
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  // Modals & Drawers state
  const [isCartOpen, setIsCartOpen] = useState<boolean>(false);
  const [isQuoteModalOpen, setIsQuoteModalOpen] = useState<boolean>(false);
  const [isAiDrawerOpen, setIsAiDrawerOpen] = useState<boolean>(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState<boolean>(false);
  const [invoiceModalData, setInvoiceModalData] = useState<Partial<InvoiceData> | undefined>(undefined);
  // Track if the user arrived via /maintenance_sat
  const [isMaintenanceRoute, setIsMaintenanceRoute] = useState<boolean>(false);
  const [showMaintenancePanel, setShowMaintenancePanel] = useState<boolean>(false);

  // Expose global open method for Official Invoice Modal
  useEffect(() => {
    (window as any).__openOfficialInvoice = (invoiceData?: Partial<InvoiceData>) => {
      setInvoiceModalData(invoiceData);
      setIsInvoiceModalOpen(true);
    };
  }, []);

  // Quote modal prefill
  const [quotePole, setQuotePole] = useState<PoleType>("SOLUTIONS_NUMERIQUES");
  const [quoteTitle, setQuoteTitle] = useState<string>("Demande de Service Sur-Mesure");

  // Listen to event-bus for global notifications or reactive updates & parse URL params
  useEffect(() => {
    // Check URL parameters for direct deep-linking
    const urlParams = new URLSearchParams(window.location.search);
    const tabParam = urlParams.get("tab");

    // Admin Backdoor (Strict: /maintenance_sat)
    if (window.location.pathname === "/maintenance_sat" || window.location.search.includes("maintenance_sat")) {
      setIsMaintenanceRoute(true);
      setIsAuthModalOpen(true);
      // Clean up the URL
      window.history.replaceState({}, "", "/");
    }

    // Ancien lien « /?tab=… » : on affiche la page et on remplace l'adresse par la nouvelle (paramètres conservés)
    const legacy = legacyTabFromUrl();
    if (legacy && legacy !== "404") {
      urlParams.delete("tab");
      const rest = urlParams.toString();
      window.history.replaceState({}, "", `${pathForTab(legacy)}${rest ? `?${rest}` : ""}`);
    }
    void tabParam;
    setActiveTab(tabFromUrl());
    urlReady.current = true;

    const unsub1 = eventBus.subscribe("QUOTE_CREATED", () => {});
    const unsub2 = eventBus.subscribe(EVENTS.ROLE_CHANGED, () => {
      if (store.isLoggedIn) {
        // Connexion : tableau de bord, sauf si elle a été demandée depuis une page (on y reste)
        if (!authStaysOnPage.current) setActiveTab("dashboard");
      } else {
        // User logged out → go to home
        setActiveTab("home");
      }
    });
    return () => {
      unsub1();
      unsub2();
    };
  }, []);

  const handleOpenQuoteModal = (pole?: PoleType, title?: string) => {
    // Demandes de devis fermées (Pilotage du site) : le visiteur est dirigé vers la page Contact
    if (!isModuleOn(config, "quotes")) {
      setActiveTab("contact");
      return;
    }
    if (pole) setQuotePole(pole);
    if (title) setQuoteTitle(title);
    setIsQuoteModalOpen(true);
  };

  const handleOpenQuoteWithPrompt = (promptText: string) => {
    setQuoteTitle(`Recommandation IA : ${promptText}`);
    setIsQuoteModalOpen(true);
  };

  const handleAuthSuccess = () => {
    // If user came from /maintenance_sat, show control panel only
    if (isMaintenanceRoute) {
      setShowMaintenancePanel(true);
      return;
    }

    // Brouillon de devis d'un visiteur : envoyé maintenant (référent ambassadeur et type de projet conservés ;
    // en cas d'échec, le brouillon reste et le formulaire le reprend).
    const hadQuoteDraft = !!store.getQuoteDraft()?.serviceTitle;
    void finalizeQuoteDraft();

    // Connexion demandée depuis une page : on y reste pour terminer l'action (sauf devis envoyé → « Mes devis »)
    const stay = authStaysOnPage.current && !hadQuoteDraft;
    authStaysOnPage.current = false;
    if (!stay) setActiveTab("dashboard");
  };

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
                {/* Service fermé par l'administration (Pilotage du site) : page d'information ; l'admin garde l'accès */}
                {!isTabOpen(config, activeTab) &&
                  (store.isLoggedIn && store.currentUser.role === "ADMIN" ? (
                    <ServiceClosedPage
                      adminPreview
                      onNavigateHome={() => setActiveTab("home")}
                      onContact={() => setActiveTab("contact")}
                    />
                  ) : (
                    <ServiceClosedPage
                      onNavigateHome={() => setActiveTab("home")}
                      onContact={() => setActiveTab("contact")}
                    />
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

                    {activeTab === "conseil" && (
                      <ConseilPage onOpenQuoteModal={handleOpenQuoteModal} currency={currency} />
                    )}

                    {activeTab === "academy" && <AcademyView currency={currency} />}

                    {activeTab === "marketplace" && <MarketplaceView currency={currency} />}

                    {activeTab === "boutique" && (
                      <BoutiqueView onOpenCart={() => setIsCartOpen(true)} currency={currency} />
                    )}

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
              </Suspense>
            </PublicLayout>
          )}

          {/* Global Drawers & Modals (outside layouts to prevent unmounting on navigation) */}
          <CartDrawer isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} currency={currency} />

          <QuoteModal
            isOpen={isQuoteModalOpen}
            onClose={() => setIsQuoteModalOpen(false)}
            defaultPole={quotePole}
            defaultServiceTitle={quoteTitle}
            onOpenAuthModal={openAuthToDashboard}
          />

          <AIAssistantDrawer
            isOpen={isAiDrawerOpen && isModuleOn(config, "aiAssistant")}
            onClose={() => setIsAiDrawerOpen(false)}
            onOpenQuoteWithPrompt={handleOpenQuoteWithPrompt}
          />

          <AuthModal isOpen={isAuthModalOpen} onClose={() => setIsAuthModalOpen(false)} onSuccess={handleAuthSuccess} />

          <QuoteDocumentHost />
          <CertificateHost />
          <OfficialInvoiceModal
            isOpen={isInvoiceModalOpen}
            onClose={() => setIsInvoiceModalOpen(false)}
            initialInvoice={invoiceModalData}
            currency={currency}
          />
        </SiteNavProvider>
      </AppErrorBoundary>
    </SmoothScrollProvider>
  );
}
