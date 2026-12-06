import React from "react";
import { SiteHeader } from "./SiteHeader";
import { SiteFooter } from "./SiteFooter";
import { WhatsAppFab } from "./WhatsAppFab";
import { TopBanner } from "./TopBanner";
import { MobileTabBar } from "./MobileTabBar";

interface PublicLayoutProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  currency: "FCFA" | "EUR";
  setCurrency: (c: "FCFA" | "EUR") => void;
  onOpenCart: () => void;
  onOpenQuoteModal: () => void;
  onOpenAiDrawer: () => void;
  onOpenAuthModal: () => void;
  children: React.ReactNode;
}

export const PublicLayout: React.FC<PublicLayoutProps> = ({
  activeTab,
  setActiveTab,
  onOpenQuoteModal,
  onOpenAuthModal,
  children,
}) => {
  return (
    <div className="min-h-screen bg-white text-navy-900 flex flex-col font-body selection:bg-gold-500 selection:text-navy-950 overflow-x-clip w-full max-w-full pb-[calc(64px+env(safe-area-inset-bottom))] lg:pb-0">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-navy-900 focus:px-4 focus:py-2 focus:font-semibold focus:text-on-strong"
      >
        Aller au contenu
      </a>

      <TopBanner onNavigate={setActiveTab} />

      <SiteHeader
        activeTab={activeTab}
        onNavigate={setActiveTab}
        onOpenQuoteModal={onOpenQuoteModal}
        onOpenAuthModal={onOpenAuthModal}
      />

      <main id="main-content" className="flex-1 w-full max-w-full overflow-x-clip">
        {children}
      </main>

      {/* Boutique : pas de pied de page, comme une boutique en ligne (page claire, centrée sur les produits) */}
      {activeTab !== "boutique" && <SiteFooter onNavigate={setActiveTab} onOpenQuoteModal={onOpenQuoteModal} />}

      <WhatsAppFab />

      {/* Mobile et tablette : barre de navigation inférieure (absente sur ordinateur) */}
      <MobileTabBar activeTab={activeTab} onNavigate={setActiveTab} onOpenAuthModal={onOpenAuthModal} />
    </div>
  );
};
