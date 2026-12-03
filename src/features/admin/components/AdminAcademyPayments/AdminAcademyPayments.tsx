/**
 * Academy — encaissements et retraits (admin) :
 *  - inscriptions payantes EN_ATTENTE : « Paiement reçu » (→ PAYE) ou « Refuser » (inscription annulée) ;
 *  - demandes de retrait des formateurs EN_ATTENTE : « Marquer payé » ou « Refuser » (motif).
 * Écritures via `adminApi`, revalidées par le serveur avec enrollmentDecisionSchema / trainerPayoutProcessSchema.
 */
import React from "react";
import { Banknote, CheckCircle2, RefreshCw, Wallet, XCircle } from "lucide-react";
import { trainerPayoutProcessSchema, type AdminTrainerPayoutDTO } from "@/services/api/contract/domains/admin";
import { formatCurrency } from "@/config/constants";
import { Button, Card, CardHeader, DataTable, useNotice } from "@/shared/ui";
import { AdminFormDialog } from "../AdminFormDialog";
import { useAdminConfirm } from "../../hooks/useAdminFeedback";
import {
  METHOD_LABELS,
  REJECT_FIELDS,
  enrollmentColumns as buildEnrollmentColumns,
  payoutColumns as buildPayoutColumns,
} from "./columns";
import { useAcademyPayments } from "./useAcademyPayments";

export const AdminAcademyPayments: React.FC<{ currency: "FCFA" | "EUR" }> = ({ currency }) => {
  const { notify, noticeEl } = useNotice();
  const { confirm, confirmDialog } = useAdminConfirm();
  const {
    enrollments,
    payouts,
    loading,
    error,
    rejecting,
    setRejecting,
    reload,
    decideEnrollment,
    payPayout,
    rejectPayout,
  } = useAcademyPayments(currency, notify);
  const enrollmentColumns = buildEnrollmentColumns(currency);
  const payoutColumns = buildPayoutColumns(currency);

  return (
    <div className="space-y-5">
      {noticeEl}
      {error && (
        <div
          role="alert"
          className="flex flex-col items-start gap-3 rounded-2xl border border-danger-500/40 bg-danger-500/10 p-4 text-[13.5px] text-navy-900 sm:flex-row sm:items-center sm:justify-between"
        >
          <span>Encaissements indisponibles : {error}</span>
          <Button size="sm" variant="outline" onClick={reload}>
            Réessayer
          </Button>
        </div>
      )}
      <Card padding="lg">
        <CardHeader
          title={`Inscriptions à encaisser (${enrollments.length})`}
          action={
            <Button
              size="sm"
              variant="ghost"
              icon={<RefreshCw className="h-4 w-4" />}
              loading={loading}
              onClick={reload}
            >
              Actualiser
            </Button>
          }
        />
        <p className="-mt-2 mb-4 text-[13.5px] text-ink-600">
          Validez une inscription payante seulement après réception du paiement Wave / Orange Money.
        </p>
        <DataTable
          pageSize={8}
          label="Inscriptions à encaisser"
          rows={enrollments}
          loading={loading && !enrollments.length}
          rowKey={(e) => e.id}
          columns={enrollmentColumns}
          searchText={(e) => `${e.studentName} ${e.courseTitle} ${e.trainerName ?? ""}`}
          searchPlaceholder="Apprenant, formation…"
          actions={[
            {
              label: "Paiement reçu",
              icon: <CheckCircle2 className="h-4 w-4" />,
              tone: "primary",
              onClick: (e) =>
                confirm({
                  title: "Confirmer le paiement ?",
                  message: `${e.studentName} a réglé ${formatCurrency(e.amountFCFA, currency)} pour « ${e.courseTitle} ».`,
                  confirmLabel: "Paiement reçu",
                  onConfirm: () => decideEnrollment(e, "VALIDER"),
                }),
            },
            {
              label: "Refuser",
              icon: <XCircle className="h-4 w-4" />,
              tone: "danger",
              onClick: (e) =>
                confirm({
                  title: "Refuser cette inscription ?",
                  message: `L'inscription de ${e.studentName} à « ${e.courseTitle} » sera annulée (paiement non reçu).`,
                  confirmLabel: "Refuser",
                  danger: true,
                  onConfirm: () => decideEnrollment(e, "REFUSER"),
                }),
            },
          ]}
          empty={{
            icon: <Banknote className="h-5 w-5" />,
            title: "Aucun paiement en attente",
            text: "Les inscriptions payantes à confirmer apparaîtront ici.",
          }}
        />
      </Card>

      <Card padding="lg">
        <CardHeader title={`Retraits des formateurs (${payouts.length})`} />
        <DataTable
          pageSize={8}
          label="Retraits des formateurs"
          rows={payouts}
          loading={loading && !payouts.length}
          rowKey={(p) => p.id}
          columns={payoutColumns}
          searchText={(p) => `${p.trainerName ?? ""} ${p.phone}`}
          searchPlaceholder="Formateur, téléphone…"
          actions={[
            {
              label: "Marquer payé",
              icon: <CheckCircle2 className="h-4 w-4" />,
              tone: "primary",
              onClick: (p) =>
                confirm({
                  title: "Retrait effectué ?",
                  message: `Confirmez le versement de ${formatCurrency(p.amountFCFA, currency)} à ${p.trainerName ?? "ce formateur"} (${METHOD_LABELS[p.method] ?? p.method} ${p.phone}).`,
                  confirmLabel: "Versement effectué",
                  onConfirm: () => payPayout(p),
                }),
            },
            {
              label: "Refuser",
              icon: <XCircle className="h-4 w-4" />,
              tone: "danger",
              onClick: (p: AdminTrainerPayoutDTO) => setRejecting(p),
            },
          ]}
          empty={{
            icon: <Wallet className="h-5 w-5" />,
            title: "Aucune demande de retrait",
            text: "Les demandes des formateurs apparaîtront ici.",
          }}
        />
      </Card>

      <AdminFormDialog
        open={!!rejecting}
        onClose={() => setRejecting(null)}
        title="Refuser le retrait"
        description={
          rejecting
            ? `${rejecting.trainerName ?? "Formateur"} — ${formatCurrency(rejecting.amountFCFA, currency)}. Le montant redevient disponible dans son portefeuille.`
            : undefined
        }
        fields={REJECT_FIELDS}
        schema={trainerPayoutProcessSchema}
        submitLabel="Refuser le retrait"
        onSubmit={rejectPayout}
      />
      {confirmDialog}
    </div>
  );
};
