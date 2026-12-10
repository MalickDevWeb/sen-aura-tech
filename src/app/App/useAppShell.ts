import { useEffect, useRef, useState } from "react";
import { capturePartnerFromUrl, finalizeQuoteDraftWithFeedback } from "@/features/quotes";
import type { InvoiceData } from "@/features/documents";
import { eventBus, EVENTS } from "@/shared/state/event-bus";
import { legacyTabFromUrl, tabFromUrl } from "../router/tabs";
import { pathForTab } from "@/shared/routes";
import { store } from "@/shared/state/store";
import type { PoleType } from "@/services/api/contracts";
import { hydrateSystemConfigFromServer, isModuleOn, type useSystemConfig } from "@/config/system-config";
import { useAppEvent } from "@/shared/shell";
import { captureReferrerFromUrl } from "@/services/api/endpoints/referral";
import { hydrateSiteVisuals } from "@/shared/state/site-visuals";
import { useSessionExpiry } from "./useSessionExpiry";

/** Navigation (onglet ↔ URL), session, fenêtres globales et accès maintenance de l'application. */
export function useAppShell(initialTab: string, config: ReturnType<typeof useSystemConfig>) {
  const [activeTab, setActiveTab] = useState<string>(initialTab);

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
    void hydrateSiteVisuals(); // visuels remplacés depuis l'administration (photos, GIF)

    // Revalide la config et les visuels au retour sur l'onglet (limité à 1 fois / 15s) pour éviter d'avoir à rafraîchir (F5).
    let lastRevalidateAt = Date.now();
    const revalidateOnFocus = () => {
      if (document.visibilityState !== "visible") return;
      const now = Date.now();
      if (now - lastRevalidateAt < 15_000) return;
      lastRevalidateAt = now;
      void hydrateSystemConfigFromServer();
      void hydrateSiteVisuals();
    };
    window.addEventListener("focus", revalidateOnFocus);
    document.addEventListener("visibilitychange", revalidateOnFocus);
    return () => {
      window.removeEventListener("focus", revalidateOnFocus);
      document.removeEventListener("visibilitychange", revalidateOnFocus);
    };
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
  // Un module peut demander l'assistant IA sans connaître la coque (événement typé)
  useAppEvent("AI_ASSISTANT_OPEN", () => setIsAiDrawerOpen(true));
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const authNotice = useSessionExpiry(openAuthFromPage, isAuthModalOpen);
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
    // Lien d'ambassadeur (?amb=<MATRICULE>) sur n'importe quelle page : parrain vérifié puis mémorisé 30 jours
    void captureReferrerFromUrl(window.location.search);
    // Lien de partenaire apporteur (?partenaire=<CODE>) : partenaire vérifié puis joint aux demandes de devis (30 jours)
    void capturePartnerFromUrl(window.location.search);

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
        // Déconnexion : l'espace connecté n'est plus accessible → accueil ; une page publique reste affichée
        setActiveTab((tab) => (tab === "dashboard" ? "home" : tab));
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

    // Brouillon de devis d'un visiteur : envoyé maintenant (référent ambassadeur et type de projet conservés).
    // Le résultat est toujours dit : référence, ou échec avec « Renvoyer » / « Corriger » (le brouillon reste).
    const hadQuoteDraft = !!store.getQuoteDraft()?.serviceTitle;
    void finalizeQuoteDraftWithFeedback(() => setIsQuoteModalOpen(true));

    // Connexion demandée depuis une page : on y reste pour terminer l'action (sauf devis envoyé → « Mes devis »)
    const stay = authStaysOnPage.current && !hadQuoteDraft;
    authStaysOnPage.current = false;
    if (!stay) setActiveTab("dashboard");
  };

  return {
    activeTab,
    setActiveTab,
    authStaysOnPage,
    openAuthFromPage,
    openAuthToDashboard,
    authChecked,
    isCartOpen,
    setIsCartOpen,
    isQuoteModalOpen,
    setIsQuoteModalOpen,
    isAiDrawerOpen,
    setIsAiDrawerOpen,
    isAuthModalOpen,
    setIsAuthModalOpen,
    authNotice,
    isInvoiceModalOpen,
    setIsInvoiceModalOpen,
    invoiceModalData,
    setIsMaintenanceRoute,
    showMaintenancePanel,
    setShowMaintenancePanel,
    quotePole,
    quoteTitle,
    handleOpenQuoteModal,
    handleOpenQuoteWithPrompt,
    handleAuthSuccess,
  };
}

export type AppShell = ReturnType<typeof useAppShell>;
