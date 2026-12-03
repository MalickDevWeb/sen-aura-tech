import React from "react";
import { Receipt, FileDown } from "lucide-react";
import { Button, EmptyState, PriceDisplay, CellText, DataTable, type DataTableColumn } from "@/shared/ui";
import { canOpenInvoice, invoiceNumberForOrder, openOrderInvoice } from "../../utils/orderInvoice";
import { TabHeader } from "@/shared/components/workspace";
import { formatDate, paymentLabel } from "@/shared/utils/format";
import { BusinessStatus } from "@/shared/components/workspace/overviewHelpers";

interface ClientInvoicesTabProps {
  /** Factures dérivées des commandes (useClientDashboard) : { order, title, amountFCFA, date, status, paymentMethod } */
  myInvoices: any[];
  onNavigate?: (tab: string) => void;
}

export const ClientInvoicesTab: React.FC<ClientInvoicesTabProps> = ({ myInvoices, onNavigate }) => {
  const invoiceAvailable = canOpenInvoice();

  const columns: DataTableColumn<any>[] = [
    {
      key: "invoice",
      header: "Facture",
      primary: true,
      render: (inv) => (
        <CellText icon={<Receipt className="h-4 w-4" />} title={invoiceNumberForOrder(inv.order)} sub={inv.title} />
      ),
    },
    { key: "date", header: "Date", render: (inv) => formatDate(inv.date) || "—" },
    { key: "amount", header: "Montant", render: (inv) => <PriceDisplay amountFcfa={inv.amountFCFA} /> },
    { key: "method", header: "Paiement", hideOnMobile: true, render: (inv) => paymentLabel(inv.paymentMethod) || "—" },
    { key: "status", header: "Statut", aside: true, render: (inv) => <BusinessStatus status={inv.status} /> },
  ];

  return (
    <div className="space-y-5">
      <TabHeader
        title="Mes factures"
        count={myInvoices.length}
        subtitle="Consultez et téléchargez vos factures officielles en PDF."
      />

      <DataTable
        label="Mes factures"
        rows={myInvoices}
        rowKey={(inv) => inv.transactionRef || inv.id}
        columns={columns}
        actions={(inv) =>
          invoiceAvailable && (
            <Button
              size="sm"
              variant="outline"
              icon={<FileDown className="h-4 w-4" />}
              onClick={() => openOrderInvoice(inv.order)}
            >
              PDF
            </Button>
          )
        }
        empty={
          <EmptyState
            icon={<Receipt className="h-5 w-5" />}
            title="Aucune facture pour le moment"
            text="Vos factures apparaissent automatiquement après chaque commande sur la boutique."
            action={
              onNavigate && (
                <Button size="sm" variant="outline" onClick={() => onNavigate("boutique")}>
                  Parcourir la boutique
                </Button>
              )
            }
          />
        }
      />
    </div>
  );
};
