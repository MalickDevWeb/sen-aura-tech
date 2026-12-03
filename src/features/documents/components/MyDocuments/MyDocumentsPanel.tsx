import React, { useState } from "react";
import { Award, Eye, FileDown, FileText, Receipt, RotateCcw } from "lucide-react";
import type { MyDocumentDTO, MyDocumentType } from "@/services/api/contract/domains/documents";
import {
  Badge,
  Button,
  CellText,
  DataTable,
  Notice,
  PriceDisplay,
  type DataTableColumn,
  type DataTableFilter,
} from "@/shared/ui";
import { TabHeader } from "@/shared/components/workspace";
import { formatDate } from "@/shared/utils/format";
import { OfficialInvoiceModal } from "../OfficialInvoiceModal";
import { PAYMENT_STATUS } from "../../public/InvoiceVerificationResult";
import { useMyDocuments } from "./useMyDocuments";

const TYPES: Record<MyDocumentType, { label: string; icon: React.ReactNode }> = {
  invoice: { label: "Facture", icon: <Receipt className="h-4 w-4" /> },
  certificate: { label: "Certificat", icon: <Award className="h-4 w-4" /> },
  quote: { label: "Devis", icon: <FileText className="h-4 w-4" /> },
};

const FILTERS: DataTableFilter<MyDocumentDTO>[] = [
  { id: "all", label: "Tous" },
  { id: "invoice", label: "Factures", match: (d) => d.documentType === "invoice" },
  { id: "certificate", label: "Certificats", match: (d) => d.documentType === "certificate" },
  { id: "quote", label: "Devis", match: (d) => d.documentType === "quote" },
];

const columns: DataTableColumn<MyDocumentDTO>[] = [
  {
    key: "doc",
    header: "Document",
    primary: true,
    render: (d) => (
      <CellText icon={TYPES[d.documentType].icon} title={d.documentId} sub={d.label || TYPES[d.documentType].label} />
    ),
  },
  { key: "type", header: "Type", hideOnMobile: true, render: (d) => TYPES[d.documentType].label },
  { key: "date", header: "Date", render: (d) => formatDate(d.createdAt) || "—" },
  {
    key: "amount",
    header: "Montant",
    render: (d) => (d.totalFCFA !== undefined ? <PriceDisplay amountFcfa={d.totalFCFA} /> : "—"),
  },
  {
    key: "status",
    header: "Statut",
    aside: true,
    render: (d) =>
      d.paymentStatus ? (
        <Badge tone={PAYMENT_STATUS[d.paymentStatus].tone}>{PAYMENT_STATUS[d.paymentStatus].label}</Badge>
      ) : d.status === "DISPONIBLE" ? (
        <Badge tone="success">Disponible</Badge>
      ) : (
        <Badge tone={d.status === "ECHEC" ? "danger" : "neutral"}>{d.status === "ECHEC" ? "Échec" : "À générer"}</Badge>
      ),
  },
];

/**
 * « Mes factures & documents » : factures émises par le serveur (détail et PDF dans la fenêtre de facture
 * officielle), certificats et PDF archivés du compte connecté.
 */
export const MyDocumentsPanel: React.FC<{ emptyAction?: React.ReactNode }> = ({ emptyAction }) => {
  const { documents, loading, error, reload } = useMyDocuments();
  const [openInvoice, setOpenInvoice] = useState<string | null>(null);

  return (
    <div className="space-y-5">
      <TabHeader
        title="Mes factures & documents"
        count={documents.length}
        subtitle="Vos factures officielles (vérifiables par leur numéro), certificats et documents PDF."
      />

      {error && (
        <Notice
          tone="error"
          action={
            <Button size="sm" variant="outline" icon={<RotateCcw className="h-3.5 w-3.5" />} onClick={reload}>
              Réessayer
            </Button>
          }
        >
          {error}
        </Notice>
      )}

      <DataTable
        label="Mes factures et documents"
        rows={documents}
        rowKey={(d) => `${d.documentType}-${d.id}`}
        columns={columns}
        filters={FILTERS}
        searchText={(d) => `${d.documentId} ${d.label || ""}`}
        searchPlaceholder="Numéro ou intitulé"
        pageSize={10}
        loading={loading}
        actions={(d) =>
          d.documentType === "invoice" ? (
            <Button
              size="sm"
              variant="outline"
              icon={<Eye className="h-4 w-4" />}
              onClick={() => setOpenInvoice(d.documentId)}
            >
              Voir la facture
            </Button>
          ) : (
            d.url && (
              <a
                href={d.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-navy-900 underline"
              >
                <FileDown className="h-4 w-4" aria-hidden="true" />
                PDF
              </a>
            )
          )
        }
        empty={{
          icon: <Receipt className="h-5 w-5" />,
          title: "Aucun document pour le moment",
          text: "Vos factures apparaissent après chaque commande ou prestation ; vos certificats à la fin d'une formation.",
          action: emptyAction,
        }}
      />

      <OfficialInvoiceModal
        isOpen={!!openInvoice}
        invoiceNumber={openInvoice || undefined}
        onClose={() => setOpenInvoice(null)}
      />
    </div>
  );
};
