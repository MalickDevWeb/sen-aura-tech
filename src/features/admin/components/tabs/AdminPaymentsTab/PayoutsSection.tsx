/** Paiements (admin) → Reversements : file unique des retraits (formateurs, prestataires, ambassadeurs, partenaires). */
import React, { useCallback, useEffect, useState } from "react";
import { useCan } from "@/shared/shell";
import { HandCoins, RefreshCw, Send } from "lucide-react";
import { formatCurrency } from "@/config/constants";
import { paymentsApi } from "@/services/api/endpoints/payments";
import { fieldErrorsOf } from "@/services/api/endpoints/admin";
import { payoutDecisionSchema, type PayoutDTO } from "@/services/api/contract/domains/payments.schemas";
import { Button, Card, CardHeader, DataTable, Notice, Select, useNotice } from "@/shared/ui";
import { PAYOUT_METHOD_LABELS, PAYOUT_ORIGIN_LABELS } from "@/shared/components/payment";
import { AdminFormDialog } from "../../AdminFormDialog";
import { allowIf } from "../../../hooks/teamGate";
import { payoutColumns } from "./columns";
import { PAYOUT_FIELDS } from "./forms";
import { payoutNotifyButton, payoutNotifyRowAction } from "./payoutNotify";

const STATUS_OPTIONS = [
  { value: "EN_ATTENTE", label: "À traiter" },
  { value: "PAYE", label: "Payés" },
  { value: "REJETE", label: "Rejetés" },
  { value: "ALL", label: "Tous" },
];
const ORIGIN_OPTIONS = [
  { value: "", label: "Toutes les origines" },
  ...Object.entries(PAYOUT_ORIGIN_LABELS).map(([value, label]) => ({ value, label: `${label}s` })),
];

export const PayoutsSection: React.FC = () => {
  const { notify, noticeEl } = useNotice();
  const [status, setStatus] = useState("EN_ATTENTE");
  const [origin, setOrigin] = useState("");
  const [rows, setRows] = useState<PayoutDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deciding, setDeciding] = useState<PayoutDTO | null>(null);
  const canProcess = useCan("paiements.reversements", "valider");

  const reload = useCallback(async () => {
    setLoading(true);
    const res = await paymentsApi.payouts({ status, origin });
    if (res.ok) setRows(res.data?.payouts ?? []);
    setError(res.ok ? null : res.error || "Reversements indisponibles.");
    setLoading(false);
  }, [status, origin]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const decide = async (data: { decision: "PAYE" | "REJETE"; transactionRef?: string; notes?: string }) => {
    if (!deciding) return;
    const res = await paymentsApi.decidePayout(deciding.id, data);
    if (!res.ok || !res.data) {
      // 409 « déjà traitée » (autre admin, ou route historique academy / ambassadeurs) : la file est relue.
      if (res.status === 409 && !fieldErrorsOf(res)) void reload();
      return { error: res.error || "Décision non enregistrée.", fieldErrors: fieldErrorsOf(res) };
    }
    const updated = res.data.payout;
    setRows((list) => list.flatMap((x) => (x.id !== updated.id ? [x] : status === "ALL" ? [updated] : [])));
    notify("success", res.data.message || "Décision enregistrée.", payoutNotifyButton(updated));
  };

  return (
    <Card padding="lg">
      {noticeEl}
      <CardHeader
        title={`Reversements (${rows.length})`}
        action={
          <Button size="sm" variant="ghost" icon={<RefreshCw className="h-4 w-4" />} loading={loading} onClick={reload}>
            Actualiser
          </Button>
        }
      />
      <div className="mb-4 grid gap-3 sm:grid-cols-2">
        <Select label="Statut" value={status} options={STATUS_OPTIONS} onChange={(e) => setStatus(e.target.value)} />
        <Select label="Origine" value={origin} options={ORIGIN_OPTIONS} onChange={(e) => setOrigin(e.target.value)} />
      </div>
      {error && (
        <Notice tone="error" className="mb-4">
          {error}
        </Notice>
      )}
      <DataTable<PayoutDTO>
        pageSize={10}
        label="Reversements"
        rows={rows}
        loading={loading && !rows.length}
        rowKey={(x) => x.id}
        columns={payoutColumns}
        searchText={(x) =>
          `${x.number ?? ""} ${x.beneficiaryName ?? ""} ${x.beneficiaryRef ?? ""} ${x.phone ?? ""} ${x.transactionRef ?? ""}`
        }
        searchPlaceholder="N° RET-…, bénéficiaire, téléphone, référence…"
        actions={[
          payoutNotifyRowAction,
          allowIf(canProcess, {
            label: "Traiter",
            icon: <Send className="h-4 w-4" />,
            tone: "primary",
            hidden: (x) => x.status !== "EN_ATTENTE",
            onClick: (x) => setDeciding(x),
          }),
        ]}
        empty={{
          icon: <HandCoins className="h-5 w-5" />,
          title: "Aucune demande",
          text: "Les demandes de retrait apparaîtront ici.",
        }}
      />
      <AdminFormDialog
        open={!!deciding}
        onClose={() => setDeciding(null)}
        title={deciding?.number ? `Traiter la demande ${deciding.number}` : "Traiter la demande de retrait"}
        description={
          deciding
            ? `${deciding.beneficiaryName ?? "Bénéficiaire"} — ${formatCurrency(deciding.amountFCFA)} par ${PAYOUT_METHOD_LABELS[deciding.method]} (${deciding.phone || deciding.bankAccount || "—"}). Effectuez le versement avant de le déclarer.`
            : undefined
        }
        fields={PAYOUT_FIELDS}
        schema={payoutDecisionSchema}
        submitLabel="Enregistrer la décision"
        onSubmit={(_v, data) => decide(data)}
      />
    </Card>
  );
};
