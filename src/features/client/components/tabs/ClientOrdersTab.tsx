import React, { useCallback, useState } from "react";
import { ShoppingBag, Eye, FileDown, RefreshCw, MapPin } from "lucide-react";
import {
  Button,
  Dialog,
  EmptyState,
  PriceDisplay,
  CellText,
  DataTable,
  Notice,
  type DataTableColumn,
} from "@/shared/ui";
import { canOpenInvoice, openOrderInvoice } from "../../utils/orderInvoice";
import { TabHeader } from "@/shared/components/workspace";
import { formatDate, paymentLabel } from "@/shared/utils/format";
import { BusinessStatus } from "@/shared/components/workspace/overviewHelpers";

interface ClientOrdersTabProps {
  myOrders: any[];
  onNavigate?: (tab: string) => void;
  /** Actualise les statuts depuis le serveur */
  onRefresh?: () => void;
  refreshing?: boolean;
  syncError?: string;
}

const itemsSummary = (o: any) =>
  (o.items || [])
    .map((it: any) => it.product?.name ?? it.name)
    .filter(Boolean)
    .join(", ");

const itemsCount = (o: any) => (o.items || []).reduce((n: number, it: any) => n + (Number(it.quantity) || 1), 0);

export const ClientOrdersTab: React.FC<ClientOrdersTabProps> = ({
  myOrders,
  onNavigate,
  onRefresh,
  refreshing,
  syncError,
}) => {
  const [selected, setSelected] = useState<any | null>(null);
  const closeDetail = useCallback(() => setSelected(null), []);
  const invoiceAvailable = canOpenInvoice();

  const columns: DataTableColumn<any>[] = [
    {
      key: "order",
      header: "Commande",
      primary: true,
      render: (o) => (
        <CellText
          icon={<ShoppingBag className="h-4 w-4" />}
          title={`Commande #${o.id}`}
          sub={itemsSummary(o) || "Boutique SEN AURA TECH"}
        />
      ),
    },
    { key: "date", header: "Date", render: (o) => formatDate(o.createdAt) || "—" },
    { key: "items", header: "Articles", render: (o) => itemsCount(o) },
    { key: "total", header: "Total", render: (o) => <PriceDisplay amountFcfa={o.totalFCFA} /> },
    { key: "payment", header: "Paiement", hideOnMobile: true, render: (o) => paymentLabel(o.paymentMethod) || "—" },
    {
      key: "status",
      header: "Statut",
      aside: true,
      render: (o) => <BusinessStatus status={o.status || o.paymentStatus} />,
    },
  ];

  return (
    <div className="space-y-5">
      <TabHeader
        title="Mes commandes"
        count={myOrders.length}
        subtitle="Vos achats sur la boutique, leur statut de paiement et leurs factures."
        actions={
          <>
            {onRefresh && (
              <Button
                variant="ghost"
                size="sm"
                icon={<RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />}
                onClick={onRefresh}
                disabled={refreshing}
              >
                Actualiser
              </Button>
            )}
            {onNavigate && (
              <Button variant="outline" size="sm" onClick={() => onNavigate("boutique")}>
                Visiter la boutique
              </Button>
            )}
          </>
        }
      />

      {syncError && <Notice tone="error">{syncError}</Notice>}

      <DataTable
        label="Mes commandes boutique"
        rows={myOrders}
        rowKey={(o) => o.id}
        columns={columns}
        loading={refreshing}
        actions={(o) => (
          <>
            <Button size="sm" variant="outline" icon={<Eye className="h-4 w-4" />} onClick={() => setSelected(o)}>
              Détails
            </Button>
            {invoiceAvailable && (
              <Button
                size="sm"
                variant="ghost"
                icon={<FileDown className="h-4 w-4" />}
                onClick={() => openOrderInvoice(o)}
              >
                Facture
              </Button>
            )}
          </>
        )}
        empty={
          <EmptyState
            icon={<ShoppingBag className="h-5 w-5" />}
            title="Aucune commande pour le moment"
            text="Ordinateurs, réseaux, caméras, solaire : vos achats sur la boutique apparaîtront ici."
            action={
              onNavigate && (
                <Button size="sm" onClick={() => onNavigate("boutique")}>
                  Découvrir la boutique
                </Button>
              )
            }
          />
        }
      />

      <Dialog
        open={!!selected}
        onClose={closeDetail}
        size="lg"
        title={selected ? `Commande #${selected.id}` : ""}
        description={selected ? `Passée le ${formatDate(selected.createdAt, { withTime: true })}` : undefined}
        footer={
          selected &&
          invoiceAvailable && (
            <Button
              variant="secondary"
              icon={<FileDown className="h-4 w-4" />}
              onClick={() => openOrderInvoice(selected)}
            >
              Voir la facture (PDF)
            </Button>
          )
        }
      >
        {selected && (
          <div className="space-y-4 text-[14px] text-ink-700">
            <div className="flex flex-wrap items-center gap-2">
              <BusinessStatus status={selected.status || selected.paymentStatus} />
              {selected.paymentMethod && (
                <span className="text-[13px] text-ink-500">Paiement : {paymentLabel(selected.paymentMethod)}</span>
              )}
            </div>
            <ul className="divide-y divide-ink-100 overflow-hidden rounded-2xl border border-ink-100">
              {(selected.items || []).map((it: any, i: number) => {
                const qty = it.quantity || 1;
                const unit = it.product?.priceFCFA ?? it.priceFCFA ?? 0;
                return (
                  <li
                    key={`${it.product?.id ?? it.name ?? "ligne"}-${i}`}
                    className="flex items-start justify-between gap-3 px-4 py-3"
                  >
                    <span className="min-w-0">
                      <span className="block font-semibold leading-snug text-navy-900">
                        {it.product?.name ?? it.name}
                      </span>
                      <span className="mt-0.5 block text-[12.5px] text-ink-500">
                        Qté {qty}
                        {qty > 1 && (
                          <>
                            {" × "}
                            <PriceDisplay amountFcfa={unit} className="!font-medium !text-ink-500" />
                          </>
                        )}
                      </span>
                    </span>
                    <PriceDisplay amountFcfa={unit * qty} className="shrink-0 whitespace-nowrap" />
                  </li>
                );
              })}
              <li className="flex items-center justify-between gap-3 bg-ink-50 px-4 py-3">
                <span className="font-semibold text-navy-900">Total</span>
                <PriceDisplay amountFcfa={selected.totalFCFA} className="whitespace-nowrap text-[17px]" />
              </li>
            </ul>
            {selected.shippingAddress && (
              <p className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold-600" aria-hidden="true" />
                <span>
                  Livraison : {selected.shippingAddress}
                  {selected.region &&
                  !String(selected.shippingAddress).toLowerCase().includes(String(selected.region).toLowerCase())
                    ? ` — ${selected.region}`
                    : ""}
                </span>
              </p>
            )}
          </div>
        )}
      </Dialog>
    </div>
  );
};
