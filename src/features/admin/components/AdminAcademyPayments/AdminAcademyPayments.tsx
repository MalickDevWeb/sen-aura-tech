/**
 * Academy — encaissements et retraits (admin) :
 *  - inscriptions payantes EN_ATTENTE : « Paiement reçu » (→ PAYE) ou « Refuser » (inscription annulée) ;
 *  - demandes de retrait des formateurs EN_ATTENTE : « Marquer payé » (référence de la transaction obligatoire) ou
 *    « Refuser » (motif). La décision est celle de paiements (seul maître des retraits) : une seule par demande.
 * Écritures via `adminApi`, revalidées par le serveur avec enrollmentDecisionSchema / trainerPayoutProcessSchema.
 */
import React from "react";
import { useRights } from "@/shared/shell";
import { Banknote, CheckCircle2, RefreshCw, Wallet, XCircle } from "lucide-react";
import {
  trainerPayoutProcessSchema,
  type AdminEnrollmentDTO,
  type AdminTrainerPayoutDTO,
} from "@/services/api/contract/domains/admin";
import { formatCurrency } from "@/config/constants";
import { Button, Card, CardHeader, DataTable, useNotice } from "@/shared/ui";
import { AdminFormDialog } from "../AdminFormDialog";
import { useAdminConfirm } from "../../hooks/useAdminFeedback";
import { allowIf } from "../../hooks/teamGate";
import {
  METHOD_LABELS,
  PAY_FIELDS,
  REJECT_FIELDS,
  enrollmentColumns as buildEnrollmentColumns,
  payoutColumns as buildPayoutColumns,
} from "./columns";
import { useAcademyPayments } from "./useAcademyPayments";

export const AdminAcademyPayments: React.FC<{ currency: "FCFA" | "EUR" }> = ({ currency }) => {
  const { notify, noticeEl } = useNotice();
  const { confirm, confirmDialog } = useAdminConfirm();
  const can = useRights({
    enrollments: ["academy.inscriptions", "lire"],
    payouts: ["academy.reversements", "lire"],
    decide: ["academy.inscriptions", "valider"],
    process: ["academy.reversements", "valider"],
  });
  const { enrollments, payouts, loading, error, deciding, setDeciding, reload, decideEnrollment, processPayout } =
    useAcademyPayments(currency, notify, can);
  const canDecideEnrollment = can.decide;
  const canProcessPayout = can.process;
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
      {can.enrollments && (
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
          <DataTable<AdminEnrollmentDTO>
            pageSize={8}
            label="Inscriptions à encaisser"
            rows={enrollments}
            loading={loading && !enrollments.length}
            rowKey={(e) => e.id}
            columns={enrollmentColumns}
            searchText={(e) => `${e.studentName} ${e.courseTitle} ${e.trainerName ?? ""}`}
            searchPlaceholder="Apprenant, formation…"
            actions={[
              allowIf(canDecideEnrollment, {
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
              }),
              allowIf(canDecideEnrollment, {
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
              }),
            ]}
            empty={{
              icon: <Banknote className="h-5 w-5" />,
              title: "Aucun paiement en attente",
              text: "Les inscriptions payantes à confirmer apparaîtront ici.",
            }}
          />
        </Card>
      )}

      {can.payouts && (
        <Card padding="lg">
          <CardHeader title={`Retraits des formateurs (${payouts.length})`} />
          <DataTable<AdminTrainerPayoutDTO>
            pageSize={8}
            label="Retraits des formateurs"
            rows={payouts}
            loading={loading && !payouts.length}
            rowKey={(p) => p.id}
            columns={payoutColumns}
            searchText={(p) => `${p.trainerName ?? ""} ${p.phone}`}
            searchPlaceholder="Formateur, téléphone…"
            actions={[
              allowIf(canProcessPayout, {
                label: "Marquer payé",
                icon: <CheckCircle2 className="h-4 w-4" />,
                tone: "primary",
                onClick: (p) => setDeciding({ payout: p, decision: "PAYE" }),
              }),
              allowIf(canProcessPayout, {
                label: "Refuser",
                icon: <XCircle className="h-4 w-4" />,
                tone: "danger",
                onClick: (p) => setDeciding({ payout: p, decision: "REJETE" }),
              }),
            ]}
            empty={{
              icon: <Wallet className="h-5 w-5" />,
              title: "Aucune demande de retrait",
              text: "Les demandes des formateurs apparaîtront ici.",
            }}
          />
        </Card>
      )}

      <AdminFormDialog
        open={!!deciding}
        onClose={() => setDeciding(null)}
        title={deciding?.decision === "REJETE" ? "Refuser le retrait" : "Retrait versé"}
        description={
          deciding
            ? deciding.decision === "REJETE"
              ? `${deciding.payout.trainerName ?? "Formateur"} — ${formatCurrency(deciding.payout.amountFCFA, currency)}. Le montant redevient disponible dans son portefeuille.`
              : `Versez ${formatCurrency(deciding.payout.amountFCFA, currency)} à ${deciding.payout.trainerName ?? "ce formateur"} (${METHOD_LABELS[deciding.payout.method] ?? deciding.payout.method} ${deciding.payout.phone}), puis saisissez la référence de la transaction.`
            : undefined
        }
        fields={deciding?.decision === "REJETE" ? REJECT_FIELDS : PAY_FIELDS}
        schema={trainerPayoutProcessSchema}
        submitLabel={deciding?.decision === "REJETE" ? "Refuser le retrait" : "Enregistrer le versement"}
        onSubmit={processPayout}
      />
      {confirmDialog}
    </div>
  );
};
