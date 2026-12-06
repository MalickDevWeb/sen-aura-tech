/**
 * Paiements (admin) → Encaissements : filtres (statut, « À rembourser », opérateur, objet), confirmer, paiement reçu
 * en retard (commande annulée), déclarer un échec, annuler un paiement resté sans suite (motif obligatoire),
 * rembourser.
 */
import React from "react";
import { useCan } from "@/shared/shell";
import { Banknote, RefreshCw } from "lucide-react";
import { formatCurrency } from "@/config/constants";
import {
  paymentConfirmSchema,
  paymentFailSchema,
  paymentRefundSchema,
  PAYMENT_STATUSES,
} from "@/services/api/contract/domains/payments.schemas";
import { cancelReasonSchema } from "@/services/api/contract/domains/cancel-reason";
import { Button, Card, CardHeader, DataTable, Notice, ReasonDialog, Select, useNotice } from "@/shared/ui";
import { PAYMENT_PURPOSE_LABELS, PAYMENT_STATUS } from "@/shared/components/payment";
import { AdminFormDialog } from "../../AdminFormDialog";
import { paymentColumns } from "./columns";
import { CONFIRM_FIELDS, FAIL_FIELDS, REFUND_FIELDS } from "./forms";
import { paymentActions } from "./paymentActions";
import { usePaymentsAdmin, type PaymentDialogKind } from "./usePaymentsAdmin";

/** « À rembourser » : tous les statuts, seulement les paiements dont le remboursement est requis. */
const TO_REFUND = "A_REMBOURSER";
const STATUS_OPTIONS = [
  ...PAYMENT_STATUSES.map((s) => ({ value: s, label: PAYMENT_STATUS[s].label })),
  { value: TO_REFUND, label: "À rembourser" },
  { value: "ALL", label: "Tous les statuts" },
];
const METHOD_OPTIONS = [
  { value: "", label: "Tous les opérateurs" },
  { value: "wave", label: "Wave" },
  { value: "orange_money", label: "Orange Money" },
];
const PURPOSE_OPTIONS = [
  { value: "", label: "Tous les objets" },
  ...Object.entries(PAYMENT_PURPOSE_LABELS).map(([value, label]) => ({ value, label })),
];

export const PaymentsSection: React.FC = () => {
  const { notify, noticeEl } = useNotice();
  const { filter, setFilter, rows, loading, error, reload, dialog, setDialog, submit, cancel } =
    usePaymentsAdmin(notify);
  const p = dialog?.payment;
  const remaining = p ? p.amountFCFA - p.refundedFCFA : 0;
  // Confirmer et rembourser : paiements × valider ; déclarer un échec : × modifier ; annuler : × supprimer
  const canValidate = useCan("paiements.paiements", "valider");
  const canEdit = useCan("paiements.paiements", "modifier");
  const canDelete = useCan("paiements.paiements", "supprimer");
  const open = (kind: PaymentDialogKind) => (payment: (typeof rows)[number]) => setDialog({ kind, payment });
  const late = dialog?.kind === "late";

  return (
    <Card padding="lg">
      {noticeEl}
      <CardHeader
        title={`Encaissements (${rows.length})`}
        action={
          <Button size="sm" variant="ghost" icon={<RefreshCw className="h-4 w-4" />} loading={loading} onClick={reload}>
            Actualiser
          </Button>
        }
      />
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <Select
          label="Statut"
          value={filter.refundRequired ? TO_REFUND : (filter.status ?? "EN_ATTENTE")}
          options={STATUS_OPTIONS}
          onChange={(e) =>
            setFilter(
              e.target.value === TO_REFUND
                ? { ...filter, status: "ALL", refundRequired: true }
                : { ...filter, status: e.target.value, refundRequired: undefined },
            )
          }
        />
        <Select
          label="Opérateur"
          value={filter.method ?? ""}
          options={METHOD_OPTIONS}
          onChange={(e) => setFilter({ ...filter, method: e.target.value })}
        />
        <Select
          label="Objet"
          value={filter.purpose ?? ""}
          options={PURPOSE_OPTIONS}
          onChange={(e) => setFilter({ ...filter, purpose: e.target.value })}
        />
      </div>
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
        label="Encaissements"
        rows={rows}
        loading={loading && !rows.length}
        rowKey={(x) => x.id}
        columns={paymentColumns}
        searchText={(x) =>
          `${x.reference} ${x.objectReference} ${x.payerName} ${x.payerPhone ?? ""} ${x.operatorReference ?? ""}`
        }
        searchPlaceholder="Référence, client, téléphone…"
        actions={paymentActions({ canValidate, canEdit, canDelete, open })}
        empty={{
          icon: <Banknote className="h-5 w-5" />,
          title: "Aucun paiement",
          text: "Aucun paiement ne correspond à ces filtres.",
        }}
      />
      <AdminFormDialog
        open={dialog?.kind === "confirm" || late}
        onClose={() => setDialog(null)}
        title={late ? "Paiement reçu en retard" : "Confirmer le paiement"}
        description={
          p
            ? `${p.payerName} — ${formatCurrency(p.amountFCFA)} pour ${p.objectReference}. Confirmez seulement après avoir constaté la réception.${
                late
                  ? " La commande reste annulée : le paiement passera « À rembourser ». Remboursez le client ou proposez-lui de repasser commande."
                  : ""
              }`
            : undefined
        }
        fields={CONFIRM_FIELDS}
        schema={paymentConfirmSchema}
        submitLabel={late ? "Paiement reçu en retard" : "Paiement reçu"}
        onSubmit={(_v, data) => submit(data)}
      />
      <AdminFormDialog
        open={dialog?.kind === "fail"}
        onClose={() => setDialog(null)}
        title="Déclarer un échec"
        description={
          p ? `${p.reference} — ${p.payerName}. Le paiement repassera « en attente » si le client réessaie.` : undefined
        }
        fields={FAIL_FIELDS}
        schema={paymentFailSchema}
        submitLabel="Déclarer l'échec"
        onSubmit={(_v, data) => submit(data)}
      />
      <ReasonDialog
        open={dialog?.kind === "cancel"}
        onClose={() => setDialog(null)}
        title="Annuler ce paiement ?"
        message={
          p
            ? `${p.reference} — ${p.payerName}, ${formatCurrency(p.amountFCFA)} pour ${p.objectReference}. Le paiement passe « Annulé » ; l'objet d'origine n'est pas modifié. Un paiement confirmé ne s'annule pas : il se rembourse.`
            : undefined
        }
        schema={cancelReasonSchema}
        label="Motif de l'annulation"
        hint="5 à 1 000 caractères, journalisé."
        confirmLabel="Annuler le paiement"
        onConfirm={cancel}
      />
      <AdminFormDialog
        open={dialog?.kind === "refund"}
        onClose={() => setDialog(null)}
        title="Enregistrer un remboursement"
        description={
          p
            ? `Effectuez d'abord le remboursement chez ${p.method === "orange_money" ? "Orange Money" : "Wave"}. Reste remboursable : ${formatCurrency(remaining)}.`
            : undefined
        }
        fields={REFUND_FIELDS}
        initial={{ amountFCFA: String(remaining) }}
        schema={paymentRefundSchema}
        submitLabel="Enregistrer le remboursement"
        onSubmit={(_v, data) => submit(data)}
      />
    </Card>
  );
};
