/** Facture officielle : actions (PDF fidèle à l'écran, envoi par e-mail, relance de paiement WhatsApp). */
import { useState } from "react";
import { formatCurrency } from "@/config/constants";
import { startPayment } from "@/services/payments";
import { notificationsApi } from "@/services/api/endpoints/notifications";
import { emailSendSchema } from "@/services/api/contract/domains/quotes";
import { validate } from "@/shared/validation";
import type { InvoiceData } from "./invoice-data";
import { reloadIfStaleChunk } from "@/shared/components/staleChunk";

export type InvoiceNotice = { tone: "success" | "error"; text: string } | null;

export function useInvoiceActions(
  invoice: InvoiceData | null,
  headerTitle: string,
  setNotice: (n: InvoiceNotice) => void,
) {
  const [isExportingPDF, setIsExportingPDF] = useState(false);
  const [isSendingEmail, setIsSendingEmail] = useState(false);

  const handleDownloadPDF = async () => {
    if (!invoice) return;
    setIsExportingPDF(true);
    setNotice(null);
    try {
      const fileName = `${headerTitle.replace(/\s+/g, "_")}_SENAURA_${invoice.invoiceNumber}.pdf`;
      const node = document.getElementById("printable-invoice");
      if (!node) throw new Error("document introuvable");
      // PDF = copie fidèle du document affiché ; l'archivage (facultatif) ne bloque jamais le téléchargement.
      const [{ exportElementToPdf }, { archivePdfInBackground }] = await Promise.all([
        import("@/services/documents/domToPdf"),
        import("@/services/documents/pdfGenerator"),
      ]);
      const blob = await exportElementToPdf(node, {
        fileName,
        title: `${headerTitle} ${invoice.invoiceNumber}`,
        orientation: "portrait",
      });
      archivePdfInBackground(blob, "sen_aura_invoices", "invoice", invoice.invoiceNumber || "invoice");
    } catch (err) {
      if (reloadIfStaleChunk(err)) return; // onglet d'une ancienne version : la page se recharge
      console.error(err);
      setNotice({
        tone: "error",
        text: "Le PDF n'a pas pu être généré. Utilisez « Imprimer » puis « Enregistrer en PDF ».",
      });
    } finally {
      setIsExportingPDF(false);
    }
  };

  /** Envoi : mise en file d'attente via notificationsApi.sendEmail (POST /api/email/send). */
  const handleSendEmail = async () => {
    if (!invoice?.clientInfo.email) return;
    setIsSendingEmail(true);
    setNotice(null);
    try {
      const payload = {
        to: invoice.clientInfo.email,
        subject: `${headerTitle} ${invoice.invoiceNumber} — SEN AURA TECH`,
        body: `Bonjour ${invoice.clientInfo.name},\n\nVeuillez trouver le récapitulatif de votre ${headerTitle.toLowerCase()} n° ${invoice.invoiceNumber} d'un montant de ${formatCurrency(invoice.totalFCFA, "FCFA")}.\n\nVérification : ${invoice.verificationUrl || ""}\n\nSEN AURA TECH`,
        invoiceNumber: /^[A-Za-z0-9-]{3,40}$/.test(invoice.invoiceNumber) ? invoice.invoiceNumber : undefined,
      };
      const check = validate(emailSendSchema, payload);
      if (!check.ok) {
        setNotice({ tone: "error", text: Object.values(check.errors)[0] || "E-mail invalide." });
        return;
      }
      const res = await notificationsApi.sendEmail(check.data);
      if (!res.ok) {
        setNotice({ tone: "error", text: res.error || "L'e-mail n'a pas pu être envoyé." });
        return;
      }
      setNotice({ tone: "success", text: res.data?.message || `E-mail programmé pour ${invoice.clientInfo.email}.` });
    } finally {
      setIsSendingEmail(false);
    }
  };

  const handleSendWhatsapp = () => {
    if (!invoice) return;
    void startPayment({
      purpose: "INVOICE",
      reference: invoice.invoiceNumber,
      amountFCFA: invoice.totalFCFA,
      customer: { name: invoice.clientInfo.name },
      description: invoice.items?.[0]?.description,
    });
  };

  return { isExportingPDF, isSendingEmail, handleDownloadPDF, handleSendEmail, handleSendWhatsapp };
}
