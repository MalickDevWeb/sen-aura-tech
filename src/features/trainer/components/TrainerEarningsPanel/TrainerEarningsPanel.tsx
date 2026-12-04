/**
 * Portefeuille & honoraires du formateur : GET /api/trainer/earnings (inscriptions PAYÉES de SES formations × part
 * formateur) et demande de versement POST /api/trainer/payouts/request (statut EN_ATTENTE jusqu'au traitement admin).
 */
import React, { useCallback, useEffect, useState } from "react";
import { getSession } from "@/shared/shell";
import { Send, Wallet } from "lucide-react";
import { formatCurrency } from "@/config/constants";
import { Button, Card, CardHeader, DataTable, Input, Notice, PhoneInput, Select } from "@/shared/ui";
import { TabHeader } from "@/shared/components/workspace";
import { useValidatedForm } from "@/shared/validation";
import { PAYOUT_METHODS, payoutRequestSchema } from "@/services/api/contract/domains/academy.schemas";
import { trainerApi, type TrainerEarningsDTO, type TrainerPayoutDTO } from "@/services/api/endpoints/trainer";
import { METHOD_LABEL, buildPayoutColumns } from "./payoutColumns";
import { BalanceCard } from "./BalanceCard";
import { CourseEarningsCard } from "./CourseEarningsCard";

const nationalPhone = (p?: string) => (p || "").replace(/^\s*\+?221\s*/, "");

export const TrainerEarningsPanel: React.FC<{ currency: "FCFA" | "EUR"; onBalance?: (balance: number) => void }> = ({
  currency,
  onBalance,
}) => {
  const [earnings, setEarnings] = useState<TrainerEarningsDTO | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<TrainerPayoutDTO["method"]>("WAVE");
  const [phone, setPhone] = useState(nationalPhone(getSession().user.phone));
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
          // 409 : le solde a changé pendant la demande (autre opération en cours) → solde relu, à vérifier avant de réessayer.
          if (r.status === 409) void load();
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

  const payoutColumns = buildPayoutColumns(currency);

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
          <BalanceCard earnings={earnings} balance={balance} currency={currency} />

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
          <CourseEarningsCard earnings={earnings} currency={currency} />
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
