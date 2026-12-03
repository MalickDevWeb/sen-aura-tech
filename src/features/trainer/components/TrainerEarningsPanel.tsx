/**
 * Portefeuille & honoraires du formateur : GET /api/trainer/earnings (inscriptions PAYÉES de SES formations × part
 * formateur) et demande de versement POST /api/trainer/payouts/request (statut EN_ATTENTE jusqu'au traitement admin).
 */
import React, { useCallback, useEffect, useState } from "react";
import { Send, Wallet } from "lucide-react";
import { formatCurrency } from "@/config/constants";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  DataTable,
  EmptyState,
  Input,
  Notice,
  PhoneInput,
  Select,
  type DataTableColumn,
} from "@/shared/ui";
import { TabHeader } from "@/shared/components/workspace";
import { formatDate } from "@/shared/utils/format";
import { useValidatedForm } from "@/shared/validation";
import { store } from "@/shared/state/store";
import { PAYOUT_METHODS, payoutRequestSchema } from "@/services/api/contract/domains/academy.schemas";
import { trainerApi, type TrainerEarningsDTO, type TrainerPayoutDTO } from "@/services/api/endpoints/trainer";

const METHOD_LABEL: Record<TrainerPayoutDTO["method"], string> = {
  WAVE: "Wave",
  ORANGE_MONEY: "Orange Money",
  VIREMENT: "Virement bancaire",
};
const STATUS: Record<TrainerPayoutDTO["status"], { tone: "success" | "warning" | "danger"; label: string }> = {
  PAYE: { tone: "success", label: "Versé" },
  EN_ATTENTE: { tone: "warning", label: "En attente" },
  REJETE: { tone: "danger", label: "Rejeté" },
};

const nationalPhone = (p?: string) => (p || "").replace(/^\s*\+?221\s*/, "");

export const TrainerEarningsPanel: React.FC<{ currency: "FCFA" | "EUR"; onBalance?: (balance: number) => void }> = ({
  currency,
  onBalance,
}) => {
  const [earnings, setEarnings] = useState<TrainerEarningsDTO | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<TrainerPayoutDTO["method"]>("WAVE");
  const [phone, setPhone] = useState(nationalPhone(store.currentUser.phone));
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const { errors, submit, clearError, setServerErrors } = useValidatedForm(payoutRequestSchema);

  const load = useCallback(async () => {
    const r = await trainerApi.getEarnings();
    if (r.ok && r.data?.earnings) {
      setEarnings(r.data.earnings);
      setLoadError(null);
      onBalance?.(r.data.earnings.balanceFCFA);
    } else setLoadError(r.error || "Honoraires indisponibles.");
  }, [onBalance]);

  useEffect(() => {
    void load();
  }, [load]);

  const onSubmit = (ev: React.FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    setFormError(null);
    setSuccess(null);
    void submit(
      { amountFCFA: amount === "" ? undefined : amount, method, phone },
      async (data) => {
        setSaving(true);
        const r = await trainerApi.requestPayout({
          amountFCFA: data.amountFCFA,
          method: data.method,
          phone: data.phone ?? "",
        });
        setSaving(false);
        if (!r.ok || !r.data?.payout) {
          if (r.data?.fieldErrors) setServerErrors(r.data.fieldErrors);
          setFormError(r.error || "Demande non enregistrée.");
          return;
        }
        setSuccess(
          `Demande de versement de ${formatCurrency(r.data.payout.amountFCFA, currency)} enregistrée (${METHOD_LABEL[r.data.payout.method]}). Elle sera traitée par l'équipe SEN AURA Academy.`,
        );
        setAmount("");
        void load();
      },
      ev.currentTarget,
    );
  };

  const payoutColumns: DataTableColumn<TrainerPayoutDTO>[] = [
    {
      key: "date",
      header: "Demande",
      primary: true,
      render: (p) => <span className="font-semibold text-navy-900">{formatDate(p.requestedAt)}</span>,
    },
    {
      key: "amount",
      header: "Montant",
      align: "right",
      render: (p) => <span className="font-semibold">{formatCurrency(p.amountFCFA, currency)}</span>,
    },
    { key: "method", header: "Moyen", render: (p) => `${METHOD_LABEL[p.method]} · ${p.phone}` },
    {
      key: "status",
      header: "Statut",
      aside: true,
      render: (p) => <Badge tone={STATUS[p.status].tone}>{STATUS[p.status].label}</Badge>,
    },
  ];

  const balance = earnings?.balanceFCFA ?? 0;

  return (
    <>
      <TabHeader
        title="Portefeuille & honoraires"
        subtitle={`Vos honoraires sur les inscriptions payées (part formateur : ${earnings?.sharePercent ?? 70} %).`}
      />
      {loadError && <Notice tone="error">{loadError}</Notice>}

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-3">
        <div className="space-y-5">
          <div className="rounded-2xl bg-navy-900 p-6 shadow-card">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold-500 text-navy-950">
              <Wallet className="h-5 w-5" />
            </span>
            <p className="mt-4 text-[13px] text-navy-100">Solde disponible</p>
            <p className="mt-1 text-[28px] font-extrabold text-on-strong" data-testid="trainer-balance">
              {earnings ? formatCurrency(balance, currency) : "—"}
            </p>
            {earnings && (
              <dl className="mt-3 space-y-1 text-[12.5px] text-navy-100">
                <div className="flex justify-between gap-2">
                  <dt>Honoraires acquis</dt>
                  <dd className="font-semibold text-on-strong">{formatCurrency(earnings.earnedFCFA, currency)}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt>Déjà versé</dt>
                  <dd className="font-semibold text-on-strong">{formatCurrency(earnings.paidOutFCFA, currency)}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt>Versements demandés</dt>
                  <dd className="font-semibold text-on-strong">{formatCurrency(earnings.requestedFCFA, currency)}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt>En attente de paiement apprenant</dt>
                  <dd className="font-semibold text-on-strong">{formatCurrency(earnings.pendingFCFA, currency)}</dd>
                </div>
              </dl>
            )}
          </div>

          <Card>
            <CardHeader title="Demander un versement" />
            <form onSubmit={onSubmit} noValidate className="space-y-3">
              {formError && (
                <Notice tone="error" onClose={() => setFormError(null)}>
                  {formError}
                </Notice>
              )}
              {success && (
                <Notice tone="success" onClose={() => setSuccess(null)}>
                  {success}
                </Notice>
              )}
              <Input
                label="Montant (FCFA)"
                name="amountFCFA"
                type="number"
                inputMode="numeric"
                min={5000}
                required
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                  clearError("amountFCFA");
                }}
                error={errors.amountFCFA}
                hint={`Minimum 5 000 FCFA · disponible : ${formatCurrency(balance, currency)}`}
              />
              <Select
                label="Moyen de versement"
                name="method"
                value={method}
                onChange={(e) => {
                  setMethod(e.target.value as TrainerPayoutDTO["method"]);
                  clearError("method");
                }}
                options={PAYOUT_METHODS.map((m) => ({ value: m, label: METHOD_LABEL[m] }))}
                error={errors.method}
              />
              <PhoneInput
                label="Numéro de réception"
                name="phone"
                required
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  clearError("phone");
                }}
                error={errors.phone}
              />
              <Button
                type="submit"
                variant="secondary"
                className="w-full"
                loading={saving}
                disabled={!earnings || balance < 5000}
                icon={<Send className="h-4 w-4" />}
              >
                Demander le versement
              </Button>
              {earnings && balance < 5000 && (
                <p className="text-[12.5px] text-ink-500">
                  Solde insuffisant : un versement nécessite au moins 5 000 FCFA disponibles.
                </p>
              )}
            </form>
          </Card>
        </div>

        <div className="min-w-0 space-y-5 lg:col-span-2">
          <Card className="min-w-0">
            <CardHeader title="Honoraires par formation" />
            {earnings && earnings.byCourse.length ? (
              <ul className="divide-y divide-ink-100">
                {earnings.byCourse.map((c) => (
                  <li key={c.courseId} className="flex items-center justify-between gap-3 py-2.5 text-[13.5px]">
                    <span className="min-w-0">
                      <span className="block truncate font-semibold text-navy-900">{c.title}</span>
                      <span className="text-[12.5px] text-ink-500">
                        {c.paidEnrollments} inscription{c.paidEnrollments > 1 ? "s" : ""} payée
                        {c.paidEnrollments > 1 ? "s" : ""}
                      </span>
                    </span>
                    <span className="shrink-0 font-bold text-navy-900">{formatCurrency(c.earnedFCFA, currency)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                icon={<Wallet className="h-5 w-5" />}
                title="Aucun honoraire pour le moment"
                text="Vos honoraires apparaîtront ici dès les premières inscriptions payées."
              />
            )}
          </Card>
          <DataTable
            label="Historique des versements"
            rows={earnings?.payouts || []}
            columns={payoutColumns}
            rowKey={(p) => p.id}
            loading={!earnings && !loadError}
            empty={{
              icon: <Wallet className="h-5 w-5" />,
              title: "Aucun versement enregistré",
              text: "Vos demandes de versement apparaîtront ici.",
            }}
          />
        </div>
      </div>
    </>
  );
};
