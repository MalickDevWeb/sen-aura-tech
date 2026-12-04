/** Feuille A4 de la facture / du reçu (modèle officiel commun aux devis). */
import React from "react";
import { formatCurrency } from "@/config/constants";
import type { DocumentContextConfig } from "@/services/documents/invoiceContext";
import {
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
import type { InvoiceData } from "./invoice-data";
import { PAYMENT_LABELS, PAYMENT_METHODS } from "./invoice-data";

export const InvoiceSheet: React.FC<{
  invoice: InvoiceData;
  contextConfig: DocumentContextConfig;
  hasQuantities: boolean;
  currency: "FCFA" | "EUR";
}> = ({ invoice, contextConfig, hasQuantities, currency }) => {
  const company = useDocumentCompany();
  return (
    <DocSheet
      id="printable-invoice"
      footer={
        <DocFooter
          left={company.footerLeft}
          right={[`Réf. de vérification : ${invoice.invoiceNumber.replace("FAC-", "SAT-")}`, company.footerRight].join(
            "  ·  ",
          )}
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
            className={`text-[12px] font-semibold ${invoice.paymentStatus === "PAYEE" ? "text-success-500" : invoice.paymentStatus === "ANNULEE" ? "text-danger-500" : "text-gold-700"}`}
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
            return [item.description, ...(hasQuantities ? [qty, docNumber(unitPrice)] : []), docNumber(item.totalFCFA)];
          })}
        />
        <DocNote>
          {contextConfig.totalSection1Label} :{" "}
          {docFcfa(invoice.items.reduce((sum, it) => sum + (Number(it.totalFCFA) || 0), 0) || invoice.totalFCFA)}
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
        label={
          invoice.paymentStatus === "PAYEE"
            ? contextConfig.recapTotalLabel
            : invoice.paymentStatus === "ANNULEE"
              ? "Facture annulée : rien à payer"
              : "Total net à payer"
        }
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

      <DocClosing amount={invoice.totalFCFA} company={company.name} phone={invoice.sellerInfo.phone || company.phone} />
    </DocSheet>
  );
};
