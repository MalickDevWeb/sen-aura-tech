/** Chargement de la facture : reprise d'un document existant ou génération par le serveur. */
import { useCallback, useEffect, useState } from "react";
import { useSystemConfig } from "@/config/system-config";
import { documentsApi } from "@/services/api/endpoints/documents";
import { invoiceGenerateSchema } from "@/services/api/contract/domains/quotes";
import { validate } from "@/shared/validation";
import type { InvoiceData } from "./invoice-data";
import { legalIds, sellerFromConfig, userClientInfo } from "./invoice-data";

export function useInvoiceLoader(isOpen: boolean, initialInvoice?: Partial<InvoiceData>) {
  const siteConfig = useSystemConfig();
  const [invoice, setInvoice] = useState<InvoiceData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: "success" | "error"; text: string } | null>(null);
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

  return { invoice, isLoading, loadError, notice, setNotice, fetchInvoiceFromBackend };
}
