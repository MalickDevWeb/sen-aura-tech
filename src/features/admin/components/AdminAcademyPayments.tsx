/**
 * Academy — encaissements et retraits (admin) :
 *  - inscriptions payantes EN_ATTENTE : « Paiement reçu » (→ PAYE) ou « Refuser » (inscription annulée) ;
 *  - demandes de retrait des formateurs EN_ATTENTE : « Marquer payé » ou « Refuser » (motif).
 * Écritures via `adminApi`, revalidées par le serveur avec enrollmentDecisionSchema / trainerPayoutProcessSchema.
 */
import React, { useCallback, useEffect, useState } from "react";
import { Banknote, CheckCircle2, RefreshCw, Wallet, XCircle } from "lucide-react";
import { adminApi, fieldErrorsOf } from "@/services/api/endpoints/admin";
import {
  enrollmentDecisionSchema,
  trainerPayoutProcessSchema,
  type AdminEnrollmentDTO,
  type AdminTrainerPayoutDTO,
} from "@/services/api/contract/domains/admin";
import { formatCurrency } from "@/config/constants";
import { validate } from "@/shared/validation";
import { Button, Card, CardHeader, DataTable, type DataTableColumn, useNotice } from "@/shared/ui";
import { timeAgo } from "@/shared/utils/format";
import { AdminFormDialog, type AdminField } from "./AdminFormDialog";
import { useAdminConfirm } from "../hooks/useAdminFeedback";

const METHOD_LABELS: Record<string, string> = { WAVE: "Wave", ORANGE_MONEY: "Orange Money", VIREMENT: "Virement" };
const REJECT_FIELDS: AdminField[] = [
  { name: "decision", label: "Décision", type: "select", options: [{ value: "REJETE", label: "Refuser le retrait" }] },
  {
    name: "note",
    label: "Motif (communiqué au formateur)",
    placeholder: "Ex. numéro Wave incorrect",
    hint: "Facultatif, 200 caractères maximum",
  },
];

export const AdminAcademyPayments: React.FC<{ currency: "FCFA" | "EUR" }> = ({ currency }) => {
  const { notify, noticeEl } = useNotice();
  const { confirm, confirmDialog } = useAdminConfirm();
  const [enrollments, setEnrollments] = useState<AdminEnrollmentDTO[]>([]);
  const [payouts, setPayouts] = useState<AdminTrainerPayoutDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<AdminTrainerPayoutDTO | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    const [e, p] = await Promise.all([
      adminApi.listAcademyEnrollments("EN_ATTENTE"),
      adminApi.listTrainerPayouts("EN_ATTENTE"),
    ]);
    if (e.ok) setEnrollments(e.data?.enrollments ?? []);
    if (p.ok) setPayouts(p.data?.payouts ?? []);
    setError(e.ok && p.ok ? null : e.error || p.error || "Données indisponibles.");
    setLoading(false);
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const decideEnrollment = async (e: AdminEnrollmentDTO, decision: "VALIDER" | "REFUSER") => {
    const checked = validate(enrollmentDecisionSchema, { decision });
    if (!checked.ok) return notify("error", checked.errors.decision || "Décision invalide.");
    const res = await adminApi.decideEnrollment(e.id, checked.data.decision);
    if (!res.ok) return notify("error", `${e.studentName} : ${res.error}`);
    setEnrollments((list) => list.filter((x) => x.id !== e.id));
    notify(
      "success",
      decision === "VALIDER"
        ? `Paiement de ${e.studentName} enregistré pour « ${e.courseTitle} ».`
        : `Inscription de ${e.studentName} annulée.`,
    );
  };

  const payPayout = async (p: AdminTrainerPayoutDTO) => {
    const res = await adminApi.processTrainerPayout(p.id, { decision: "PAYE" });
    if (!res.ok) return notify("error", `${p.trainerName ?? "Formateur"} : ${res.error}`);
    setPayouts((list) => list.filter((x) => x.id !== p.id));
    notify(
      "success",
      `Retrait de ${formatCurrency(p.amountFCFA, currency)} marqué payé pour ${p.trainerName ?? "le formateur"}.`,
    );
  };

  const rejectPayout = async (_v: Record<string, string>, data: { decision: "PAYE" | "REJETE"; note?: string }) => {
    if (!rejecting) return;
    const res = await adminApi.processTrainerPayout(rejecting.id, data);
    if (!res.ok) return { error: res.error || "Refus non enregistré.", fieldErrors: fieldErrorsOf(res) };
    setPayouts((list) => list.filter((x) => x.id !== rejecting.id));
    notify("success", `Demande de retrait de ${rejecting.trainerName ?? "ce formateur"} refusée.`);
  };

  const enrollmentColumns: DataTableColumn<AdminEnrollmentDTO>[] = [
    {
      key: "student",
      header: "Apprenant",
      primary: true,
      render: (e) => (
        <span className="block min-w-0">
          <span className="block truncate font-semibold text-navy-900">{e.studentName}</span>
          <span className="block truncate text-[12.5px] text-ink-600">{e.phone || "Sans compte"}</span>
        </span>
      ),
    },
    { key: "course", header: "Formation", render: (e) => <span className="line-clamp-2">{e.courseTitle}</span> },
    { key: "trainer", header: "Formateur", render: (e) => e.trainerName || "—" },
    {
      key: "amount",
      header: "Montant",
      className: "whitespace-nowrap",
      render: (e) => <span className="font-semibold">{formatCurrency(e.amountFCFA, currency)}</span>,
    },
    { key: "date", header: "Inscription", render: (e) => timeAgo(e.createdAt) || "—" },
  ];

  const payoutColumns: DataTableColumn<AdminTrainerPayoutDTO>[] = [
    {
      key: "trainer",
      header: "Formateur",
      primary: true,
      render: (p) => (
        <span className="block min-w-0">
          <span className="block truncate font-semibold text-navy-900">{p.trainerName || p.trainerId}</span>
          <span className="block truncate text-[12.5px] text-ink-600">
            {METHOD_LABELS[p.method] ?? p.method} · {p.phone}
          </span>
        </span>
      ),
    },
    {
      key: "amount",
      header: "Montant",
      className: "whitespace-nowrap",
      render: (p) => <span className="font-semibold">{formatCurrency(p.amountFCFA, currency)}</span>,
    },
    { key: "date", header: "Demande", render: (p) => timeAgo(p.requestedAt) || "—" },
  ];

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
