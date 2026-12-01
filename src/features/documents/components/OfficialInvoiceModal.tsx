import React, { useCallback, useEffect, useState } from "react";
import { Download, Mail, Printer, QrCode, RotateCcw, Send } from "lucide-react";
import { formatCurrency } from "@/config/constants";
import { numberToFrenchWords } from "@/services/documents/numberToFrenchWords";
import { generateInvoicePaymentWhatsAppMsg, redirectToWhatsAppPayment } from "@/services/notifications/whatsappHelper";
import { store } from "@/shared/state/store";
import { documentLogoUrl, useSystemConfig, type SystemConfig } from "@/config/system-config";
import { detectDocumentContext, DocumentContextType } from "@/services/documents/invoiceContext";
import { documentsApi } from "@/services/api/endpoints/documents";
import { notificationsApi } from "@/services/api/endpoints/notifications";
import { emailSendSchema, invoiceGenerateSchema } from "@/services/api/contract/domains/quotes";
import { validate } from "@/shared/validation";
import { Button, Dialog, FitToWidth, StatusBadge } from "@/shared/ui";
import { FormNotice } from "@/shared/components/forms/FormBlocks";
import { useStableHandler } from "@/shared/hooks/useStableHandler";

export interface InvoiceItem {
  description: string;
  quantity?: number;
  unitPriceFCFA?: number;
  totalFCFA: number;
}

export interface InvoiceData {
  invoiceNumber: string;
  transactionRef: string;
  issueDate: string;
  paymentStatus: "PAYEE" | "EN_ATTENTE" | "ANNULEE";
  documentType?: DocumentContextType | string;
  sellerInfo: {
    companyName: string;
    tagline: string;
    address: string;
    phone: string;
    email: string;
    website: string;
    ninea: string;
    rccm: string;
  };
  clientInfo: {
    name: string;
    phone: string;
    email?: string;
    address?: string;
  };
  items: InvoiceItem[];
  subtotalFCFA: number;
  vatRate: number;
  vatFCFA: number;
  totalFCFA: number;
  totalEUR: number;
  totalUSD: number;
  paymentMethod: string;
  notes?: string;
  verificationUrl?: string;
}

interface OfficialInvoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialInvoice?: Partial<InvoiceData>;
  currency?: "FCFA" | "EUR";
}

/** Vendeur : informations des réglages (Paramètres → Informations légales / Contacts). Rien d'inventé : vide = non affiché. */
/** NINEA / RCCM : toujours ceux des réglages s'ils sont renseignés (jamais une valeur d'exemple). */
function legalIds(c: SystemConfig, fromDoc?: Partial<InvoiceData["sellerInfo"]>) {
  return { ninea: c.legal?.ninea || fromDoc?.ninea || "", rccm: c.legal?.rccm || fromDoc?.rccm || "" };
}

function sellerFromConfig(c: SystemConfig): InvoiceData["sellerInfo"] {
  return {
    companyName: [c.legal?.companyName || c.branding?.name || "SEN AURA TECH", c.legal?.legalForm].filter(Boolean).join(" "),
    tagline: c.branding?.tagline || "",
    address: c.legal?.headOffice || c.contacts?.address || "",
    phone: c.contacts?.whatsapp || c.contacts?.phone || "",
    email: c.contacts?.email || "",
    website: "www.senauratech.com",
    ninea: c.legal?.ninea || "",
    rccm: c.legal?.rccm || "",
  };
}

const STATUS_KEY: Record<string, string> = { PAYEE: "PAID", EN_ATTENTE: "PENDING", ANNULEE: "CANCELLED" };

/** Impression : seul le document est imprimé, sans la fenêtre ni le site derrière. */
const PRINT_CSS = `@media print {
  body * { visibility: hidden !important; }
  #printable-invoice, #printable-invoice * { visibility: visible !important; }
  #printable-invoice { position: absolute; inset: 0 auto auto 0; width: 100% !important; border: 0 !important; box-shadow: none !important; }
  [data-fit-outer] { height: auto !important; overflow: visible !important; }
  [data-fit-inner] { transform: none !important; width: 100% !important; }
}`;

function userClientInfo(): InvoiceData["clientInfo"] {
  const u = store.currentUser;
  return {
    name: u?.fullName || "Client",
    phone: u?.phone || "",
    email: u?.email || undefined,
    address: u?.region ? `${u.region}, Sénégal` : undefined,
  };
}

/** Facture / reçu officiel : aperçu au format document (marine & or) + PDF, impression, envoi. */
export const OfficialInvoiceModal: React.FC<OfficialInvoiceModalProps> = ({ isOpen, onClose, initialInvoice, currency = "FCFA" }) => {
  const siteConfig = useSystemConfig();
  const [invoice, setInvoice] = useState<InvoiceData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isExportingPDF, setIsExportingPDF] = useState(false);
  const [isSendingEmail, setIsSendingEmail] = useState(false);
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
        items: (initialInvoice?.items || []).map((it) => ({ description: it.description, quantity: it.quantity, unitPriceFCFA: it.unitPriceFCFA, totalFCFA: it.totalFCFA })),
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
      else setLoadError(res.status === 0 ? "Le serveur ne répond pas. Réessayez dans un instant." : res.error || "Le document n'a pas pu être généré.");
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
        sellerInfo: { ...sellerFromConfig(siteConfig), ...(initialInvoice.sellerInfo || {}), ...legalIds(siteConfig, initialInvoice.sellerInfo) },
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
    (invoice?.items || []).some((it) => (it.quantity && it.quantity > 1) || (it.unitPriceFCFA && it.unitPriceFCFA > 0)) ||
    contextConfig.type === "BOUTIQUE" ||
    contextConfig.type === "INFRASTRUCTURES_TECHNIQUES";

  const handleDownloadPDF = async () => {
    if (!invoice) return;
    setIsExportingPDF(true);
    setNotice(null);
    try {
      const fileName = `${contextConfig.headerTitle.replace(/\s+/g, "_")}_SENAURA_${invoice.invoiceNumber}.pdf`;
      const node = document.getElementById("printable-invoice");
      if (!node) throw new Error("document introuvable");
      // PDF = copie fidèle du document affiché ; l'archivage (facultatif) ne bloque jamais le téléchargement.
      const [{ exportElementToPdf }, { archivePdfInBackground }] = await Promise.all([
        import("@/services/documents/domToPdf"),
        import("@/services/documents/pdfGenerator"),
      ]);
      const blob = await exportElementToPdf(node, { fileName, title: `${contextConfig.headerTitle} ${invoice.invoiceNumber}`, orientation: "portrait" });
      archivePdfInBackground(blob, "sen_aura_invoices", "invoice", invoice.invoiceNumber || "invoice");
    } catch (err) {
      console.error(err);
      setNotice({ tone: "error", text: "Le PDF n'a pas pu être généré. Utilisez « Imprimer » puis « Enregistrer en PDF »." });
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
        subject: `${contextConfig.headerTitle} ${invoice.invoiceNumber} — SEN AURA TECH`,
        body: `Bonjour ${invoice.clientInfo.name},\n\nVeuillez trouver le récapitulatif de votre ${contextConfig.headerTitle.toLowerCase()} n° ${invoice.invoiceNumber} d'un montant de ${formatCurrency(invoice.totalFCFA, "FCFA")}.\n\nVérification : ${invoice.verificationUrl || ""}\n\nSEN AURA TECH`,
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
    redirectToWhatsAppPayment(
      generateInvoicePaymentWhatsAppMsg({
        invoiceNumber: invoice.invoiceNumber,
        clientName: invoice.clientInfo.name,
        totalFCFA: invoice.totalFCFA,
        description: invoice.items?.[0]?.description,
      })
    );
  };

  const fcfa = (n: number) => formatCurrency(n, "FCFA");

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
        <Button variant="secondary" size="sm" icon={<Download className="h-4 w-4" />} loading={isExportingPDF} disabled={!invoice} onClick={handleDownloadPDF}>
          {isExportingPDF ? "Export…" : "Télécharger le PDF"}
        </Button>
        <Button variant="outline" size="sm" icon={<Printer className="h-4 w-4" />} disabled={!invoice} onClick={() => window.print()}>
          Imprimer
        </Button>
        <Button variant="outline" size="sm" icon={<Send className="h-4 w-4" />} disabled={!invoice} onClick={handleSendWhatsapp}>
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

      {notice && <FormNotice tone={notice.tone} className="mb-5">{notice.text}</FormNotice>}

      {loadError && !invoice ? (
        <FormNotice tone="error">
          <span className="flex flex-wrap items-center justify-between gap-2">
            {loadError}
            <Button variant="outline" size="sm" icon={<RotateCcw className="h-3.5 w-3.5" />} onClick={() => void fetchInvoiceFromBackend()}>
              Réessayer
            </Button>
          </span>
        </FormNotice>
      ) : isLoading || !invoice ? (
        <div className="py-20 text-center" role="status">
          <span className="mx-auto block h-10 w-10 rounded-full border-4 border-ink-200 border-t-navy-900 motion-safe:animate-spin" aria-hidden="true" />
          <p className="mt-4 text-[14px] text-ink-600">Génération du document…</p>
        </div>
      ) : (
        <div className="rounded-2xl border border-ink-100 bg-ink-50 p-2 sm:p-4">
          {/* Document à largeur fixe, réduit à l'écran sur mobile (vu en entier, comme le PDF) ; toujours clair */}
          <FitToWidth width={794}>
          <article id="printable-invoice" data-theme="light" className="w-[794px] bg-white p-10 text-navy-900 shadow-card">
            {/* En-tête */}
            <header className="flex items-start justify-between gap-6">
              <div className="flex items-start gap-4">
                <img src={documentLogoUrl(siteConfig)} alt={siteConfig.branding?.name || "SEN AURA TECH"} crossOrigin="anonymous" className="h-16 w-auto max-w-[140px] object-contain" />
                <div className="pt-1 text-[12px] leading-relaxed text-ink-600">
                  <p className="text-[13px] font-bold text-navy-900">{invoice.sellerInfo.companyName}</p>
                  <p>{contextConfig.sellerDivision}</p>
                  <p>{invoice.sellerInfo.address}</p>
                  <p>
                    Tél. {invoice.sellerInfo.phone} · {invoice.sellerInfo.website}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <h2 className="font-display text-[24px] font-extrabold uppercase tracking-wide text-navy-900">{contextConfig.headerTitle}</h2>
                <p className="text-[12.5px] font-semibold">N° {invoice.invoiceNumber}</p>
                <p className="text-[12px] text-ink-600">
                  {new Date(invoice.issueDate).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}
                </p>
                <p className="mt-1 text-[12px] font-semibold text-gold-700">{contextConfig.headerSubtitle}</p>
              </div>
            </header>

            <div className="my-6 h-1 rounded-full bg-gold-500" />

            {/* Émetteur / client */}
            <section className="grid grid-cols-2 overflow-hidden rounded-xl border border-ink-200 text-[12.5px]">
              <div className="p-4">
                <p className="mb-2 text-[11px] font-bold uppercase tracking-eyebrow text-ink-500">{contextConfig.sellerRoleLabel}</p>
                <p className="text-[14px] font-bold">SEN AURA TECH</p>
                <p>Tél. {invoice.sellerInfo.phone}</p>
                <p className="text-ink-600">{invoice.sellerInfo.email}</p>
              </div>
              <div className="border-l border-ink-200 p-4">
                <p className="mb-2 text-[11px] font-bold uppercase tracking-eyebrow text-ink-500">{contextConfig.clientRoleLabel}</p>
                <p className="text-[14px] font-bold">{invoice.clientInfo.name}</p>
                {invoice.clientInfo.address && <p>{invoice.clientInfo.address}</p>}
                {invoice.clientInfo.phone && <p>Tél. {invoice.clientInfo.phone}</p>}
                {invoice.clientInfo.email && <p className="text-ink-600">{invoice.clientInfo.email}</p>}
              </div>
            </section>

            {/* Objet */}
            <section className="mt-6 text-[12.5px]">
              <h3 className="text-[14px] font-bold">Objet</h3>
              <p className="mt-1 leading-relaxed text-ink-700">{invoice.notes || contextConfig.defaultObjet}</p>
            </section>

            {/* Lignes */}
            <section className="mt-6">
              <h3 className="mb-2 text-[14px] font-bold">
                {contextConfig.section1Title} — {fcfa(invoice.totalFCFA)}
              </h3>
              <table className="w-full overflow-hidden rounded-xl text-left text-[12.5px]">
                <thead>
                  <tr className="bg-navy-900 text-[11px] uppercase tracking-wide text-on-strong">
                    <th className="px-4 py-2.5 font-bold">{contextConfig.col1Header}</th>
                    {hasQuantities && (
                      <>
                        <th className="w-16 px-4 py-2.5 text-center font-bold">{contextConfig.col2Header || "Qté"}</th>
                        <th className="w-32 px-4 py-2.5 text-right font-bold">{contextConfig.col3Header || "P.U. (FCFA)"}</th>
                      </>
                    )}
                    <th className="w-36 px-4 py-2.5 text-right font-bold">{contextConfig.colTotalHeader}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-100 border-x border-b border-ink-200">
                  {invoice.items.length === 0 && (
                    <tr>
                      <td colSpan={hasQuantities ? 4 : 2} className="px-4 py-4 text-center text-ink-500">
                        Aucune ligne
                      </td>
                    </tr>
                  )}
                  {invoice.items.map((item, idx) => {
                    const qty = item.quantity || 1;
                    const unitPrice = item.unitPriceFCFA || Math.round(item.totalFCFA / qty);
                    return (
                      <tr key={idx}>
                        <td className="px-4 py-2.5 font-medium">{item.description}</td>
                        {hasQuantities && (
                          <>
                            <td className="px-4 py-2.5 text-center tabular-nums">{qty}</td>
                            <td className="px-4 py-2.5 text-right tabular-nums text-ink-600">{fcfa(unitPrice)}</td>
                          </>
                        )}
                        <td className="px-4 py-2.5 text-right font-bold tabular-nums">{fcfa(item.totalFCFA)}</td>
                      </tr>
                    );
                  })}
                  <tr className="bg-ink-50 font-bold">
                    <td colSpan={hasQuantities ? 3 : 1} className="px-4 py-2.5">
                      {contextConfig.totalSection1Label}
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums">
                      {/* Lignes exprimées TTC : total du tableau = somme des lignes (le récapitulatif détaille HT + TVA) */}
                      {fcfa(invoice.items.reduce((sum, it) => sum + (Number(it.totalFCFA) || 0), 0) || invoice.totalFCFA)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </section>

            {/* Prestations & garanties */}
            <section className="mt-6">
              <h3 className="mb-2 text-[14px] font-bold">{contextConfig.section2Title}</h3>
              <table className="w-full text-left text-[12.5px]">
                <thead>
                  <tr className="bg-gold-500 text-[11px] uppercase tracking-wide text-navy-950">
                    <th className="px-4 py-2.5 font-bold">Prestation / garantie</th>
                    <th className="w-40 px-4 py-2.5 text-right font-bold">Statut</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-100 border-x border-b border-ink-200">
                  {contextConfig.section2Items.map((s, idx) => (
                    <tr key={idx}>
                      <td className="px-4 py-2.5">{s.label}</td>
                      <td className="px-4 py-2.5 text-right font-semibold text-gold-800">{s.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            {/* Récapitulatif */}
            <section className="ml-auto mt-6 max-w-sm divide-y divide-ink-100 overflow-hidden rounded-xl border border-ink-200 text-[12.5px]">
              <div className="flex justify-between px-4 py-2.5">
                <span className="text-ink-600">
                  {contextConfig.recapRow1Label}
                  {invoice.vatFCFA > 0 ? " (HT)" : ""}
                </span>
                <span className="font-bold tabular-nums">{fcfa(invoice.subtotalFCFA || invoice.totalFCFA)}</span>
              </div>
              <div className="flex justify-between px-4 py-2.5">
                <span className="text-ink-600">{contextConfig.recapRow2Label}</span>
                <span className="font-semibold text-gold-800">{contextConfig.recapRow2Value}</span>
              </div>
              {invoice.vatFCFA > 0 && (
                <div className="flex justify-between px-4 py-2.5">
                  <span className="text-ink-600">TVA ({invoice.vatRate}%)</span>
                  <span className="font-bold tabular-nums">{fcfa(invoice.vatFCFA)}</span>
                </div>
              )}
              <div className="flex justify-between bg-navy-900 px-4 py-3 text-[14px] font-extrabold text-on-strong">
                <span>{contextConfig.recapTotalLabel}</span>
                <span className="tabular-nums text-gold-400">{fcfa(invoice.totalFCFA)}</span>
              </div>
            </section>
            {currency === "EUR" && <p className="mt-2 text-right text-[11.5px] text-ink-500">Soit environ {formatCurrency(invoice.totalFCFA, "EUR")}</p>}

            <p className="mt-6 border-t border-ink-100 pt-3 text-[12.5px] font-semibold">
              Arrêtée à la somme de : <span className="font-normal italic text-ink-700">{numberToFrenchWords(invoice.totalFCFA)}</span>
            </p>
            <p className="mt-1 text-[12px] text-ink-600">Mode de paiement : {invoice.paymentMethod}</p>

            {/* Pied de document */}
            <footer className="mt-6 flex items-center justify-between gap-4 border-t border-ink-100 pt-4 text-[10.5px] text-ink-500">
              <div className="flex items-center gap-2">
                <QrCode className="h-8 w-8 shrink-0 text-navy-900" aria-hidden="true" />
                <div>
                  <p className="font-bold text-navy-900">{invoice.sellerInfo.companyName}</p>
                  <p>Réf. de vérification : {invoice.invoiceNumber.replace("FAC-", "SAT-")}</p>
                </div>
              </div>
              <div className="text-right">
                <p>{contextConfig.footerLegalText}</p>
                {(invoice.sellerInfo.ninea || invoice.sellerInfo.rccm) && (
                  <p>{[invoice.sellerInfo.ninea && `NINEA : ${invoice.sellerInfo.ninea}`, invoice.sellerInfo.rccm && `RCCM : ${invoice.sellerInfo.rccm}`].filter(Boolean).join(" · ")}</p>
                )}
              </div>
            </footer>
          </article>
          </FitToWidth>
        </div>
      )}
    </Dialog>
  );
};
