/** Fenêtre de la facture officielle : aperçu, PDF, impression, envoi par e-mail ou WhatsApp. */
import React, { useCallback, useEffect, useState } from "react";
import { Download, Mail, Printer, RotateCcw, Send } from "lucide-react";
import { formatCurrency } from "@/config/constants";

import { useSystemConfig } from "@/config/system-config";
import { detectDocumentContext } from "@/services/documents/invoiceContext";
import { documentsApi } from "@/services/api/endpoints/documents";

import { invoiceGenerateSchema } from "@/services/api/contract/domains/quotes";
import { validate } from "@/shared/validation";
import { Button, Dialog, FitToWidth, StatusBadge } from "@/shared/ui";
import { FormNotice } from "@/shared/components/forms/FormBlocks";
import { useStableHandler } from "@/shared/hooks/useStableHandler";
import {
  A4_WIDTH,
  DocClosing,
  DocConditions,
  DocFooter,
  DocHeader,
  DocNote,
  DocObjet,
  DocParties,
  DocSection,
  DocSheet,
  DocSummary,
  DocTable,
  DocTotal,
  docDate,
  docFcfa,
  docNumber,
  useDocumentCompany,
} from "../OfficialDocument";
import {
  InvoiceData,
  OfficialInvoiceModalProps,
  PAYMENT_LABELS,
  PAYMENT_METHODS,
  PRINT_CSS,
  STATUS_KEY,
  legalIds,
  sellerFromConfig,
  userClientInfo,
} from "./invoice-data";
import { useInvoiceActions } from "./useInvoiceActions";

/** Facture / reçu officiel : modèle officiel commun aux devis (./OfficialDocument) + PDF, impression, envoi. */
export const OfficialInvoiceModal: React.FC<OfficialInvoiceModalProps> = ({
  isOpen,
  onClose,
  initialInvoice,
  currency = "FCFA",
}) => {
  const siteConfig = useSystemConfig();
  const company = useDocumentCompany();
  const [invoice, setInvoice] = useState<InvoiceData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const handleClose = useStableHandler(onClose);

  const fetchInvoiceFromBackend = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const client = { ...userClientInfo(), ...(initialInvoice?.clientInfo || {}) };
      const body = {
        clientName: client.name,
        clientPhone: client.phone,
        clientEmail: client.email,
        clientAddress: client.address,
        items: (initialInvoice?.items || []).map((it) => ({
          description: it.description,
          quantity: it.quantity,
          unitPriceFCFA: it.unitPriceFCFA,
          totalFCFA: it.totalFCFA,
        })),
        paymentMethod: initialInvoice?.paymentMethod || "WAVE",
        documentType: initialInvoice?.documentType,
        includeVAT: false,
      };
      // Même règle que le serveur (invoiceGenerateSchema) : rien n'est envoyé si le document est incomplet.
      const check = validate(invoiceGenerateSchema, body);
      if (!check.ok) {
        setLoadError(Object.values(check.errors)[0] || "Le document est incomplet.");
        return;
      }
      const res = await documentsApi.generateInvoice(check.data);
      if (res.ok && res.data?.invoice) setInvoice(res.data.invoice as InvoiceData);
      else
        setLoadError(
          res.status === 0
            ? "Le serveur ne répond pas. Réessayez dans un instant."
            : res.error || "Le document n'a pas pu être généré.",
        );
    } finally {
      setIsLoading(false);
    }
  }, [initialInvoice]);

  useEffect(() => {
    if (!isOpen) return;
    setNotice(null);
    setInvoice(null);
    if (initialInvoice?.invoiceNumber) {
      const subtotal = initialInvoice.subtotalFCFA || initialInvoice.totalFCFA || 0;
      const vat = initialInvoice.vatFCFA || 0;
      setInvoice({
        invoiceNumber: initialInvoice.invoiceNumber,
        transactionRef: initialInvoice.transactionRef || initialInvoice.invoiceNumber,
        issueDate: initialInvoice.issueDate || new Date().toISOString(),
        paymentStatus: initialInvoice.paymentStatus || "EN_ATTENTE",
        documentType: initialInvoice.documentType,
        sellerInfo: {
          ...sellerFromConfig(siteConfig),
          ...(initialInvoice.sellerInfo || {}),
          ...legalIds(siteConfig, initialInvoice.sellerInfo),
        },
        clientInfo: initialInvoice.clientInfo || userClientInfo(),
        items: initialInvoice.items || [],
        subtotalFCFA: subtotal,
        vatRate: initialInvoice.vatRate ?? (vat && subtotal ? Math.round((vat / subtotal) * 100) : 0),
        vatFCFA: vat,
        totalFCFA: initialInvoice.totalFCFA || 0,
        totalEUR: initialInvoice.totalEUR || 0,
        totalUSD: initialInvoice.totalUSD || 0,
        paymentMethod: initialInvoice.paymentMethod || "WAVE",
        notes: initialInvoice.notes,
        verificationUrl: `https://www.senauratech.com/verify-invoice?ref=${initialInvoice.invoiceNumber}`,
      });
    } else {
      void fetchInvoiceFromBackend();
    }
  }, [isOpen, initialInvoice, fetchInvoiceFromBackend]);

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
      title={contextConfig.headerTitle.charAt(0) + contextConfig.headerTitle.slice(1).toLowerCase()}
      description={
        <span className="flex flex-wrap items-center gap-2">
          Réf. {invoice?.invoiceNumber || "en cours de génération…"}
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
              onClick={() => void fetchInvoiceFromBackend()}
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
          <p className="mt-4 text-[14px] text-ink-600">Génération du document…</p>
        </div>
      ) : (
        <div className="rounded-2xl border border-ink-100 bg-ink-50 p-2 sm:p-4">
          {/* Document à largeur fixe, réduit à l'écran sur mobile (vu en entier, comme le PDF) ; toujours clair */}
          <FitToWidth width={A4_WIDTH}>
            <DocSheet
              id="printable-invoice"
              footer={
                <DocFooter
                  left={company.footerLeft}
                  right={[
                    `Réf. de vérification : ${invoice.invoiceNumber.replace("FAC-", "SAT-")}`,
                    company.footerRight,
                  ].join("  ·  ")}
                />
              }
            >
              <DocHeader
                kind={contextConfig.headerTitle}
                number={invoice.invoiceNumber}
                date={docDate(invoice.issueDate)}
                subtitle={contextConfig.headerSubtitle}
                extra={
                  <span
                    className={`text-[12px] font-semibold ${invoice.paymentStatus === "PAYEE" ? "text-success-500" : "text-gold-700"}`}
                  >
                    {PAYMENT_LABELS[invoice.paymentStatus] || invoice.paymentStatus}
                  </span>
                }
              />

              <DocParties
                seller={{
                  label: contextConfig.sellerRoleLabel,
                  lines: [
                    invoice.sellerInfo.companyName,
                    invoice.sellerInfo.phone && `Tél. : ${invoice.sellerInfo.phone}`,
                    invoice.sellerInfo.address || "Sénégal",
                    invoice.sellerInfo.email,
                    invoice.sellerInfo.website,
                  ],
                }}
                client={{
                  label: contextConfig.clientRoleLabel,
                  lines: [
                    invoice.clientInfo.name,
                    invoice.clientInfo.address,
                    invoice.clientInfo.phone && `Tél. : ${invoice.clientInfo.phone}`,
                    invoice.clientInfo.email,
                  ],
                }}
              />

              <DocObjet>{invoice.notes || contextConfig.defaultObjet}</DocObjet>

              <DocSection n={1} title={contextConfig.section1Title}>
                <DocTable
                  columns={[
                    { header: contextConfig.col1Header },
                    ...(hasQuantities
                      ? [
                          { header: contextConfig.col2Header || "Qté", align: "center" as const, width: 70 },
                          { header: contextConfig.col3Header || "P.U. (FCFA)", align: "right" as const, width: 130 },
                        ]
                      : []),
                    { header: contextConfig.colTotalHeader, align: "right", width: 150 },
                  ]}
                  rows={invoice.items.map((item) => {
                    const qty = item.quantity || 1;
                    const unitPrice = item.unitPriceFCFA || Math.round(item.totalFCFA / qty);
                    return [
                      item.description,
                      ...(hasQuantities ? [qty, docNumber(unitPrice)] : []),
                      docNumber(item.totalFCFA),
                    ];
                  })}
                />
                <DocNote>
                  {contextConfig.totalSection1Label} :{" "}
                  {docFcfa(
                    invoice.items.reduce((sum, it) => sum + (Number(it.totalFCFA) || 0), 0) || invoice.totalFCFA,
                  )}
                  {currency === "EUR" ? ` | Soit environ ${formatCurrency(invoice.totalFCFA, "EUR")}` : ""}
                </DocNote>
              </DocSection>

              <DocSection n={2} title={contextConfig.section2Title}>
                <DocTable
                  tone="gold"
                  columns={[{ header: "Poste" }, { header: "Statut", align: "right", width: 190 }]}
                  rows={contextConfig.section2Items.map((it) => [it.label, it.value])}
                />
              </DocSection>

              <DocSummary
                rows={[
                  [
                    `${contextConfig.recapRow1Label}${invoice.vatFCFA > 0 ? " (HT)" : ""}`,
                    docFcfa(invoice.subtotalFCFA || invoice.totalFCFA),
                  ],
                  [contextConfig.recapRow2Label, contextConfig.recapRow2Value],
                  ...(invoice.vatFCFA > 0
                    ? ([[`TVA (${invoice.vatRate} %)`, docFcfa(invoice.vatFCFA)]] as [string, string][])
                    : []),
                ]}
              />
              <DocTotal
                label={invoice.paymentStatus === "PAYEE" ? contextConfig.recapTotalLabel : "Total net à payer"}
                value={docFcfa(invoice.totalFCFA)}
              />

              <DocConditions
                n={3}
                items={[
                  `Mode de paiement : ${PAYMENT_METHODS[invoice.paymentMethod] || invoice.paymentMethod}.`,
                  invoice.transactionRef &&
                    invoice.transactionRef !== invoice.invoiceNumber &&
                    `Référence de la transaction : ${invoice.transactionRef}.`,
                  `Statut du paiement : ${(PAYMENT_LABELS[invoice.paymentStatus] || invoice.paymentStatus).toLowerCase()}.`,
                  contextConfig.footerLegalText,
                  invoice.verificationUrl &&
                    `Authenticité vérifiable sur ${invoice.verificationUrl.replace(/^https?:\/\//, "")}.`,
                ]}
              />

              <DocClosing
                amount={invoice.totalFCFA}
                company={company.name}
                phone={invoice.sellerInfo.phone || company.phone}
              />
            </DocSheet>
          </FitToWidth>
        </div>
      )}
    </Dialog>
  );
};
