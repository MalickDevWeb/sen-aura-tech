import React from "react";
import { CartDrawer } from "@/features/shop/components/CartDrawer";
import { QuoteModal } from "@/features/quotes";
import { AIAssistantDrawer } from "@/features/ai-assistant";
import { AuthModal } from "@/features/auth";
import { CertificateHost, OfficialInvoiceModal, QuoteDocumentHost } from "@/features/documents";
import { isModuleOn, type useSystemConfig } from "@/config/system-config";
import { DialogHost } from "@/shared/components/DialogHost";
import { PwaInstallBanner, PwaInstallGuideModal } from "@/shared/pwa";
import type { AppShell } from "./useAppShell";

/** Tiroirs et fenêtres globaux (hors gabarits : ils ne se démontent pas à la navigation). */
export const GlobalOverlays: React.FC<{
  a: AppShell;
  config: ReturnType<typeof useSystemConfig>;
  currency: "FCFA" | "EUR";
}> = ({ a, config, currency }) => {
  const { isCartOpen, setIsCartOpen, isQuoteModalOpen, setIsQuoteModalOpen, quotePole, quoteTitle } = a;
  const { openAuthToDashboard, isAiDrawerOpen, setIsAiDrawerOpen, handleOpenQuoteWithPrompt } = a;
  const { isAuthModalOpen, setIsAuthModalOpen, handleAuthSuccess, authNotice } = a;
  const { isInvoiceModalOpen, setIsInvoiceModalOpen, invoiceModalData } = a;
  return (
    <>
      {/* Confirmations et saisies ouvertes par les modules (confirmAction, askText) */}
      <DialogHost />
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

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onSuccess={handleAuthSuccess}
        notice={authNotice}
      />

      <QuoteDocumentHost />
      <CertificateHost />
      <OfficialInvoiceModal
        isOpen={isInvoiceModalOpen}
        onClose={() => setIsInvoiceModalOpen(false)}
        initialInvoice={invoiceModalData}
        currency={currency}
      />
      <PwaInstallBanner />
      <PwaInstallGuideModal />
    </>
  );
};
