import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Download, Heart, RefreshCw } from "lucide-react";
import type { PaymentDTO } from "@/services/api/contract/domains/payments.schemas";
import { paymentsApi } from "@/services/api/endpoints/payments";
import { formatCurrency } from "@/config/constants";
import { Button, Card, CardHeader, DataTable, Notice, type DataTableColumn } from "@/shared/ui";
import { PaymentStatusBadge } from "@/shared/components/payment";
import { timeAgo } from "@/shared/utils/format";

const csvCell = (value: string | number): string => {
  const text = String(value);
  const safe = /^[\s]*[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
};

const downloadDonations = (rows: PaymentDTO[]) => {
  const header = [
    "Date",
    "Référence",
    "Donateur",
    "Téléphone",
    "E-mail",
    "Projet",
    "Montant FCFA",
    "Remboursé FCFA",
    "Statut",
    "Moyen",
    "Référence opérateur",
  ];
  const lines = rows.map((row) =>
    [
      row.createdAt,
      row.reference,
      row.payerName,
      row.payerPhone ?? "",
      row.donorEmail ?? "",
      row.projectSlug ?? "Général",
      row.amountFCFA,
      row.refundedFCFA,
      row.status,
      row.method ?? "",
      row.operatorReference ?? "",
    ]
      .map(csvCell)
      .join(","),
  );
  const file = new Blob(["\uFEFF", [header.map(csvCell).join(","), ...lines].join("\r\n")], {
    type: "text/csv;charset=utf-8",
  });
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = "suivi-des-dons.csv";
  link.click();
  URL.revokeObjectURL(url);
};

const donationColumns: DataTableColumn<PaymentDTO>[] = [
  {
    key: "donor",
    header: "Donateur",
    primary: true,
    render: (row) => (
      <span className="block min-w-0">
        <span className="block truncate font-semibold text-navy-900">{row.payerName}</span>
        <span className="block truncate text-[12.5px] text-ink-600">{row.payerPhone || "Téléphone non renseigné"}</span>
      </span>
    ),
  },
  {
    key: "project",
    header: "Affectation",
    render: (row) => row.projectSlug || "Don général",
  },
  {
    key: "amount",
    header: "Montant",
    className: "whitespace-nowrap",
    render: (row) => (
      <span className="font-semibold">
        {formatCurrency(row.amountFCFA)}
        {row.refundedFCFA > 0 && (
          <span className="block text-xs font-normal text-ink-600">Remboursé : {formatCurrency(row.refundedFCFA)}</span>
        )}
      </span>
    ),
  },
  {
    key: "contact",
    header: "E-mail",
    hideOnMobile: true,
    render: (row) => row.donorEmail || "—",
  },
  { key: "status", header: "Statut", render: (row) => <PaymentStatusBadge status={row.status} /> },
  { key: "date", header: "Créé", hideOnMobile: true, render: (row) => timeAgo(row.createdAt) || "—" },
];

export const DonationsSection: React.FC = () => {
  const [rows, setRows] = useState<PaymentDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    const result = await paymentsApi.adminList({ purpose: "DONATION", status: "ALL" });
    if (result.ok) setRows((result.data?.payments ?? []).filter((row) => row.purpose === "DONATION"));
    setError(result.ok ? null : result.error || "Le suivi des dons est indisponible.");
    setLoading(false);
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const confirmedNet = useMemo(
    () =>
      rows.reduce(
        (total, row) =>
          ["CONFIRME", "PARTIELLEMENT_REMBOURSE", "REMBOURSE"].includes(row.status)
            ? total + Math.max(0, row.amountFCFA - row.refundedFCFA)
            : total,
        0,
      ),
    [rows],
  );

  return (
    <Card padding="lg">
      <CardHeader
        title={`Suivi des dons (${rows.length})`}
        action={
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              icon={<Download className="h-4 w-4" />}
              disabled={!rows.length}
              onClick={() => downloadDonations(rows)}
            >
              Exporter CSV
            </Button>
            <Button
              size="sm"
              variant="ghost"
              icon={<RefreshCw className="h-4 w-4" />}
              loading={loading}
              onClick={reload}
            >
              Actualiser
            </Button>
          </div>
        }
      />
      <p className="mb-4 text-sm text-ink-600">
        <span className="font-semibold text-navy-900">{formatCurrency(confirmedNet)}</span> nets confirmés · coordonnées
        visibles uniquement dans cet espace autorisé.
      </p>
      {error && (
        <Notice
          tone="error"
          className="mb-4"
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
        label="Suivi des dons"
        rows={rows}
        loading={loading && !rows.length}
        rowKey={(row) => row.id}
        columns={donationColumns}
        searchText={(row) =>
          `${row.reference} ${row.payerName} ${row.payerPhone ?? ""} ${row.donorEmail ?? ""} ${row.projectSlug ?? ""}`
        }
        searchPlaceholder="Donateur, téléphone, e-mail, projet…"
        empty={{
          icon: <Heart className="h-5 w-5" />,
          title: "Aucun don enregistré",
          text: "Les dons apparaîtront ici après leur enregistrement.",
        }}
      />
    </Card>
  );
};
