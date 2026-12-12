/** Fenêtre de la facture officielle : aperçu, PDF, impression, envoi par e-mail ou WhatsApp. */
import React from "react";
import { Download, Mail, Printer, RotateCcw, Send } from "lucide-react";
import { detectDocumentContext } from "@/services/documents/invoiceContext";
import { Button, Dialog, FitToWidth, StatusBadge } from "@/shared/ui";
import { FormNotice } from "@/shared/components/forms/FormBlocks";
import { useStableHandler } from "@/shared/hooks/useStableHandler";
import { A4_WIDTH } from "../OfficialDocument";
import type { OfficialInvoiceModalProps } from "./invoice-data";
import { PRINT_CSS, STATUS_KEY } from "./invoice-data";
import { useInvoiceActions } from "./useInvoiceActions";
import { useInvoiceLoader } from "./useInvoiceLoader";
import { InvoiceSheet } from "./InvoiceSheet";

/** Facture / reçu officiel : modèle officiel commun aux devis (./OfficialDocument) + PDF, impression, envoi. */
export const OfficialInvoiceModal: React.FC<OfficialInvoiceModalProps> = ({
  isOpen,
  onClose,
  initialInvoice,
  invoiceNumber,
  currency = "FCFA",
}) => {
  const { invoice, isLoading, loadError, notice, setNotice, reload } = useInvoiceLoader(
    isOpen,
    initialInvoice,
    invoiceNumber,
  );
  const handleClose = useStableHandler(onClose);

  const contextConfig = detectDocumentContext(invoice || initialInvoice || undefined);
  const hasQuantities =
    (invoice?.items || []).some(
      (it) => (it.quantity && it.quantity > 1) || (it.unitPriceFCFA && it.unitPriceFCFA > 0),
    ) ||
    contextConfig.type === "BOUTIQUE" ||
    contextConfig.type === "INFRASTRUCTURES_TECHNIQUES";

  const { isExportingPDF, isSendingEmail, handleDownloadPDF, handleSendEmail, handleSendWhatsapp } = useInvoiceActions(
    invoice,
    contextConfig.headerTitle,
    setNotice,
  );

  return (
    <Dialog
      open={isOpen}
      onClose={handleClose}
      size="xl"
      theme="light"
      title={contextConfig.headerTitle.charAt(0) + contextConfig.headerTitle.slice(1).toLowerCase()}
      description={
        <span className="flex flex-wrap items-center gap-2">
          Réf. {invoice?.invoiceNumber || invoiceNumber || "en cours de génération…"}
          {invoice && <StatusBadge status={STATUS_KEY[invoice.paymentStatus] || invoice.paymentStatus} />}
        </span>
      }
    >
      <style>{PRINT_CSS}</style>

      <div className="mb-5 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        <Button
          variant="secondary"
          size="sm"
          icon={<Download className="h-4 w-4" />}
          loading={isExportingPDF}
          disabled={!invoice}
          onClick={handleDownloadPDF}
        >
          {isExportingPDF ? "Export…" : "Télécharger le PDF"}
        </Button>
        <Button
          variant="outline"
          size="sm"
          icon={<Printer className="h-4 w-4" />}
          disabled={!invoice}
          onClick={() => window.print()}
        >
          Imprimer
        </Button>
        <Button
          variant="outline"
          size="sm"
          icon={<Send className="h-4 w-4" />}
          disabled={!invoice}
          onClick={handleSendWhatsapp}
        >
          WhatsApp
        </Button>
        <Button
          variant="outline"
          size="sm"
          icon={<Mail className="h-4 w-4" />}
          disabled={!invoice?.clientInfo.email}
          loading={isSendingEmail}
          title={invoice && !invoice.clientInfo.email ? "Aucune adresse e-mail client" : undefined}
          onClick={handleSendEmail}
        >
          E-mail
        </Button>
      </div>

      {notice && (
        <FormNotice tone={notice.tone} className="mb-5">
          {notice.text}
        </FormNotice>
      )}

      {loadError && !invoice ? (
        <FormNotice tone="error">
          <span className="flex flex-wrap items-center justify-between gap-2">
            {loadError}
            <Button
              variant="outline"
              size="sm"
              icon={<RotateCcw className="h-3.5 w-3.5" />}
              onClick={() => void reload()}
            >
              Réessayer
            </Button>
          </span>
        </FormNotice>
      ) : isLoading || !invoice ? (
        <div className="py-20 text-center" role="status">
          <span
            className="mx-auto block h-10 w-10 rounded-full border-4 border-ink-200 border-t-navy-900 motion-safe:animate-spin"
            aria-hidden="true"
          />
          <p className="mt-4 text-[14px] text-ink-600">
            {invoiceNumber ? "Chargement de la facture…" : "Génération du document…"}
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-ink-100 bg-ink-50 p-2 sm:p-4">
          {/* Document à largeur fixe, réduit à l'écran sur mobile (vu en entier, comme le PDF) ; toujours clair */}
          <FitToWidth width={A4_WIDTH}>
            <InvoiceSheet
              invoice={invoice}
              contextConfig={contextConfig}
              hasQuantities={hasQuantities}
              currency={currency}
            />
          </FitToWidth>
        </div>
      )}
    </Dialog>
  );
};
