/** Espace client → Mes paiements : paiements Wave / Orange Money du compte (GET /api/v1/paiements/paiements). */
import React, { useCallback, useEffect, useState } from "react";
import { CreditCard } from "lucide-react";
import { formatCurrency } from "@/config/constants";
import { paymentsApi } from "@/services/api/endpoints/payments";
import type { PaymentDTO } from "@/services/api/contract/domains/payments.schemas";
import { paymentLabel } from "@/services/payments";
import { Button, CellText, DataTable, Notice, type DataTableColumn } from "@/shared/ui";
import { TabHeader } from "@/shared/components/workspace";
import { PAYMENT_PURPOSE_LABELS, PaymentStatusBadge } from "@/shared/components/payment";
import { formatDate } from "@/shared/utils/format";

const columns: DataTableColumn<PaymentDTO>[] = [
  {
    key: "object",
    header: "Objet",
    primary: true,
    render: (p) => (
      <CellText
        icon={<CreditCard className="h-4 w-4" />}
        title={`${PAYMENT_PURPOSE_LABELS[p.purpose]} ${p.objectReference}`}
        sub={p.reference}
      />
    ),
  },
  { key: "amount", header: "Montant", className: "whitespace-nowrap", render: (p) => formatCurrency(p.amountFCFA) },
  { key: "method", header: "Moyen", render: (p) => paymentLabel(p.method) },
  { key: "status", header: "Statut", render: (p) => <PaymentStatusBadge status={p.status} /> },
  { key: "date", header: "Date", hideOnMobile: true, render: (p) => formatDate(p.confirmedAt || p.createdAt) },
];

export const ClientPaymentsTab: React.FC = () => {
  const [rows, setRows] = useState<PaymentDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    const res = await paymentsApi.mine();
    if (res.ok) setRows(res.data?.payments ?? []);
    setError(res.ok ? null : res.error || "Paiements indisponibles.");
    setLoading(false);
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  return (
    <div className="space-y-5">
      <TabHeader
        title="Mes paiements"
        count={rows.length}
        subtitle="Vos règlements Wave et Orange Money : en attente, confirmés ou remboursés."
      />
      {error && (
        <Notice
          tone="error"
          action={
            <Button size="sm" variant="outline" onClick={reload}>
              Réessayer
            </Button>
          }
        >
          {error}
        </Notice>
      )}
      <DataTable
        pageSize={10}
        label="Mes paiements"
        rows={rows}
        loading={loading && !rows.length}
        rowKey={(p) => p.id}
        columns={columns}
        empty={{
          icon: <CreditCard className="h-5 w-5" />,
          title: "Aucun paiement",
          text: "Vos paiements de commandes et de formations apparaîtront ici.",
        }}
      />
    </div>
  );
};
