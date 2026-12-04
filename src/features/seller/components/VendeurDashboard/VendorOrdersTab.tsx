/** Onglet « Commandes reçues » : filtre par statut et passage au statut suivant permis par le domaine. */
import React, { useMemo, useState } from "react";
import { ShoppingBag } from "lucide-react";
import { formatCurrency } from "@/config/constants";
import { Badge, Chips, DataTable, EmptyState, inputClass, type DataTableColumn } from "@/shared/ui";
import { TabHeader } from "@/shared/components/workspace";
import { BusinessStatus } from "@/shared/components/workspace/overviewHelpers";
import { formatDate } from "@/shared/utils/format";
import { displayParty } from "@/shared/domain";
import { ORDER_STATUS_LABELS, vendorNextStatuses, type OrderStatus } from "@/domains/commerce";
import {
  ORDER_STATUSES,
  normalizeOrderStatus,
  orderItemsLabel,
  orderTotal,
  type useVendorSpace,
} from "../../hooks/useVendorSpace";

interface VendorOrdersTabProps {
  v: ReturnType<typeof useVendorSpace>;
  currency: "FCFA" | "EUR";
  onError: (message: string | null) => void;
}

export const VendorOrdersTab: React.FC<VendorOrdersTabProps> = ({ v, currency, onError }) => {
  const [orderFilter, setOrderFilter] = useState("all");
  const [busyId, setBusyId] = useState<string | null>(null);

  const filteredOrders = useMemo(
    () => (orderFilter === "all" ? v.orders : v.orders.filter((o) => normalizeOrderStatus(o.status) === orderFilter)),
    [v.orders, orderFilter],
  );

  const changeOrderStatus = async (o: any, status: string) => {
    setBusyId(o.id);
    onError(null);
    const r = await v.updateOrderStatus(o.id, status);
    setBusyId(null);
    if (!r.ok) onError(`Statut non mis à jour : ${r.error}`);
  };

  const orderColumns: DataTableColumn<any>[] = [
    {
      key: "order",
      header: "Commande",
      primary: true,
      render: (o) => (
        <div className="min-w-0">
          <p className="truncate font-semibold text-navy-900">{orderItemsLabel(o)}</p>
          <p className="truncate text-[12.5px] text-ink-500">
            N° {o.id} · {formatDate(o.createdAt) || "—"}
          </p>
          {o.isShared && (
            <Badge tone="info" className="mt-1">
              Commande partagée (vos articles uniquement)
            </Badge>
          )}
        </div>
      ),
    },
    {
      key: "client",
      header: "Client",
      render: (o) => <span className="block truncate">{displayParty({ name: o.userName || o.client }).name}</span>,
    },
    {
      key: "total",
      header: "Votre part",
      align: "right",
      render: (o) => <span className="font-semibold">{formatCurrency(orderTotal(o), currency)}</span>,
    },
    {
      key: "status",
      header: "Statut",
      render: (o) => <BusinessStatus status={normalizeOrderStatus(o.status)} labels={ORDER_STATUS_LABELS} />,
    },
  ];

  // Seuls les passages permis par le domaine Commerce sont proposés (ex. une commande expédiée ne peut plus être annulée).
  const orderActions = (o: any) => {
    const current = normalizeOrderStatus(o.status) as OrderStatus;
    const choices = vendorNextStatuses(current, !!o.isShared);
    return o.canUpdateStatus === false || choices.length === 0 ? (
      <span className="block max-w-[11rem] text-right text-[12px] leading-snug text-ink-500">
        {o.isShared ? "Statut géré par SEN AURA TECH (commande partagée)" : "Commande clôturée"}
      </span>
    ) : (
      <select
        aria-label={`Changer le statut de la commande ${o.id}`}
        value={normalizeOrderStatus(o.status)}
        disabled={busyId === o.id}
        onChange={(e) => changeOrderStatus(o, e.target.value)}
        className={`${inputClass} h-9 w-40 rounded-full px-3 text-[13px]`}
      >
        <option value={current}>{ORDER_STATUS_LABELS[current] ?? o.status}</option>
        {choices.map((value) => (
          <option key={value} value={value}>
            {ORDER_STATUS_LABELS[value]}
          </option>
        ))}
      </select>
    );
  };

  return (
    <>
      <TabHeader title="Commandes reçues" subtitle="Suivez vos commandes et mettez à jour leur statut d'expédition." />
      <Chips
        items={[
          { id: "all", label: `Toutes (${v.orders.length})` },
          ...ORDER_STATUSES.map((s) => ({ id: s.value, label: s.label })),
        ]}
        value={orderFilter}
        onChange={setOrderFilter}
      />
      <DataTable
        label="Commandes reçues"
        rows={filteredOrders}
        columns={orderColumns}
        rowKey={(o) => String(o.id)}
        actions={orderActions}
        loading={v.loading}
        empty={
          <EmptyState
            icon={<ShoppingBag className="h-5 w-5" />}
            title={v.orders.length ? "Aucune commande avec ce statut" : "Aucune commande pour le moment"}
            text={v.orders.length ? undefined : "Les commandes passées sur vos produits apparaîtront ici."}
          />
        }
      />
    </>
  );
};
