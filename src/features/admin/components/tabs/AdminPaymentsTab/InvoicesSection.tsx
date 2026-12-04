/**
 * Paiements (admin) → Factures : toutes les factures émises, et « Annuler la facture » pour une facture jamais payée
 * émise par erreur (POST /api/v1/documents/factures/:numero/annulation, motif obligatoire). Une facture payée ne
 * s'annule que par un remboursement intégral (409). Une facture annulée garde son numéro et s'affiche « Annulée »,
 * y compris sur la page publique de vérification.
 */
import React, { useCallback, useEffect, useState } from "react";
import { useCan } from "@/shared/shell";
import { Ban, ExternalLink, Receipt, RefreshCw } from "lucide-react";
import {
  invoiceCancelSchema,
  type InvoicePaymentStatus,
  type MyDocumentDTO,
} from "@/services/api/contract/domains/documents";
import { documentsApi } from "@/services/api/endpoints/documents";
import { invoiceVerificationPath } from "@/shared/routes";
import { formatDate } from "@/shared/utils/format";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  CellText,
  DataTable,
  Notice,
  PriceDisplay,
  ReasonDialog,
  useNotice,
  type BadgeTone,
  type DataTableColumn,
} from "@/shared/ui";
import { allowIf } from "../../../hooks/teamGate";

const STATUS: Record<InvoicePaymentStatus, { label: string; tone: BadgeTone }> = {
  PAYEE: { label: "Payée", tone: "success" },
  EN_ATTENTE: { label: "En attente de paiement", tone: "warning" },
  ANNULEE: { label: "Annulée", tone: "danger" },
};

const columns: DataTableColumn<MyDocumentDTO>[] = [
  {
    key: "number",
    header: "Facture",
    primary: true,
    render: (d) => (
      <CellText icon={<Receipt className="h-4 w-4" />} title={d.documentId} sub={d.label || d.sourceId || "—"} />
    ),
  },
  { key: "date", header: "Émise le", render: (d) => formatDate(d.createdAt) || "—" },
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
      d.paymentStatus ? <Badge tone={STATUS[d.paymentStatus].tone}>{STATUS[d.paymentStatus].label}</Badge> : "—",
  },
];

export const InvoicesSection: React.FC = () => {
  const { notify, noticeEl } = useNotice();
  const [rows, setRows] = useState<MyDocumentDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [target, setTarget] = useState<MyDocumentDTO | null>(null);
  const canCancel = useCan("documents.factures", "supprimer");

  const reload = useCallback(async () => {
    setLoading(true);
    const res = await documentsApi.mine("invoice");
    if (res.ok) setRows(res.data?.documents ?? []);
    setError(res.ok ? null : res.error || "Factures indisponibles.");
    setLoading(false);
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const cancel = async (reason: string): Promise<string | void> => {
    if (!target) return;
    const res = await documentsApi.cancelInvoice(target.documentId, { reason });
    if (!res.ok || !res.data?.invoice) {
      if (res.status === 409) void reload();
      return res.error || "L'annulation n'a pas pu être enregistrée.";
    }
    const status = res.data.invoice.paymentStatus;
    setRows((list) => list.map((d) => (d.documentId === target.documentId ? { ...d, paymentStatus: status } : d)));
    notify("success", `Facture ${target.documentId} annulée : son numéro est conservé, elle n'est plus valable.`);
  };

  return (
    <Card padding="lg">
      {noticeEl}
      <CardHeader
        title={`Factures (${rows.length})`}
        action={
          <Button size="sm" variant="ghost" icon={<RefreshCw className="h-4 w-4" />} loading={loading} onClick={reload}>
            Actualiser
          </Button>
        }
      />
      <p className="-mt-2 mb-4 text-[13.5px] text-ink-600">
        Une facture jamais payée émise par erreur s'annule avec un motif. Une facture payée ne s'annule que par un
        remboursement intégral, depuis Encaissements.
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
      <DataTable<MyDocumentDTO>
        pageSize={10}
        label="Factures"
        rows={rows}
        loading={loading && !rows.length}
        rowKey={(d) => d.documentId}
        columns={columns}
        filters={[
          { id: "all", label: "Toutes" },
          { id: "due", label: "En attente", match: (d) => d.paymentStatus === "EN_ATTENTE" },
          { id: "paid", label: "Payées", match: (d) => d.paymentStatus === "PAYEE" },
          { id: "cancelled", label: "Annulées", match: (d) => d.paymentStatus === "ANNULEE" },
        ]}
        searchText={(d) => `${d.documentId} ${d.label ?? ""} ${d.sourceId ?? ""}`}
        searchPlaceholder="Numéro, intitulé, commande…"
        actions={[
          {
            label: "Vérification publique",
            icon: <ExternalLink className="h-4 w-4" />,
            href: (d) => invoiceVerificationPath(d.documentId),
            onClick: () => undefined,
          },
          allowIf(canCancel, {
            label: "Annuler la facture",
            icon: <Ban className="h-4 w-4" />,
            tone: "danger",
            hidden: (d) => d.paymentStatus !== "EN_ATTENTE",
            onClick: (d) => setTarget(d),
          }),
        ]}
        empty={{
          icon: <Receipt className="h-5 w-5" />,
          title: "Aucune facture",
          text: "Les factures émises (commandes payées, factures libres) apparaissent ici.",
        }}
      />
      <ReasonDialog
        open={!!target}
        onClose={() => setTarget(null)}
        title="Annuler cette facture ?"
        message={
          target
            ? `Facture ${target.documentId} : elle passe « Annulée » (numéro conservé, rien n'est effacé) et son paiement attendu est abandonné. La page publique de vérification la montrera annulée.`
            : undefined
        }
        schema={invoiceCancelSchema}
        label="Motif de l'annulation"
        hint="5 à 500 caractères, journalisé."
        confirmLabel="Annuler la facture"
        onConfirm={cancel}
      />
    </Card>
  );
};
