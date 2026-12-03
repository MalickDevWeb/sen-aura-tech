import React, { useCallback, useState } from "react";
import { Wallet, ArrowDownToLine, TrendingUp, Send, Smartphone } from "lucide-react";
import { store } from "@/shared/state/store";
import { formatCurrency } from "@/config/constants";
import {
  Button,
  Dialog,
  EmptyState,
  Input,
  PhoneInput,
  PriceDisplay,
  StatCard,
  CellText,
  DataTable,
  Notice,
  type DataTableColumn,
} from "@/shared/ui";
import type { PayoutMethod, PayoutResult } from "../../hooks/useProDashboard";
import {
  WORKSPACE_LIMITS,
  proPayoutSchema,
  type ProEarningsDTO,
  type ProPayoutDTO,
  type ProPayoutInput,
} from "@/services/api/contract/domains/workspace";
import { useValidatedForm } from "@/shared/validation";
import { TabHeader } from "@/shared/components/workspace";
import { formatDate, paymentLabel } from "@/shared/utils/format";
import { BusinessStatus } from "@/shared/components/workspace/overviewHelpers";

const MIN_PAYOUT = WORKSPACE_LIMITS.minPayoutFCFA;
const METHODS: { id: PayoutMethod; label: string }[] = [
  { id: "WAVE", label: "Wave" },
  { id: "ORANGE_MONEY", label: "Orange Money" },
  { id: "FREE_MONEY", label: "Free Money" },
];

interface ProPayoutsTabProps {
  earnings: ProEarningsDTO;
  payouts: ProPayoutDTO[];
  loading: boolean;
  /** Demande validée par proPayoutSchema ; le serveur revalide et plafonne au solde disponible. */
  onRequestPayout: (input: ProPayoutInput) => Promise<PayoutResult>;
}

const localPhone = (p?: string) => (p || "").replace(/^\+?221\s*/, "").trim();

export const ProPayoutsTab: React.FC<ProPayoutsTabProps> = ({ earnings, payouts, loading, onRequestPayout }) => {
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<PayoutMethod>("WAVE");
  const [phone, setPhone] = useState(localPhone(store.currentUser.phone));
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [receipt, setReceipt] = useState<ProPayoutDTO | null>(null);
  const form = useValidatedForm(proPayoutSchema);
  const { setServerErrors } = form;

  const balance = earnings.availableBalanceFCFA;
  const closeDialog = useCallback(() => {
    setOpen(false);
    setError("");
    setServerErrors(null);
  }, [setServerErrors]);

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const root = e.currentTarget;
    setError("");
    void form.submit(
      { amountFCFA: amount, paymentMethod: method, phone },
      async (input) => {
        // Plafond affiché côté navigateur ; le serveur le revérifie sur son propre calcul du solde.
        if (input.amountFCFA > balance) {
          setServerErrors({ amountFCFA: `Montant supérieur à votre solde disponible (${formatCurrency(balance)}).` });
          return;
        }
        setSending(true);
        const res = await onRequestPayout(input);
        setSending(false);
        if (res.ok === false) {
          setServerErrors(res.fieldErrors);
          setError(res.error);
          return;
        }
        setReceipt(res.payout);
        setAmount("");
        setOpen(false);
      },
      root,
    );
  };

  const columns: DataTableColumn<any>[] = [
    {
      key: "payout",
      header: "Retrait",
      primary: true,
      render: (p) => (
        <CellText
          icon={<ArrowDownToLine className="h-4 w-4" />}
          title={paymentLabel(p.paymentMethod) || "Mobile Money"}
          sub={p.transactionRef || p.id}
        />
      ),
    },
    { key: "date", header: "Date", render: (p) => formatDate(p.requestedAt || p.createdAt || p.timestamp) || "—" },
    { key: "phone", header: "Numéro", render: (p) => p.phone || "—" },
    { key: "amount", header: "Montant", render: (p) => <PriceDisplay amountFcfa={Number(p.amountFCFA) || 0} /> },
    {
      key: "status",
      header: "Statut",
      aside: true,
      render: (p) => <BusinessStatus status={p.status || "EN_ATTENTE"} />,
    },
  ];

  return (
    <div className="space-y-5">
      <TabHeader
        title="Portefeuille Wave / OM"
        subtitle="Vos gains d'interventions et vos demandes de retrait vers Wave, Orange Money ou Free Money."
        actions={
          <Button
            variant="secondary"
            size="sm"
            icon={<Send className="h-4 w-4" />}
            onClick={() => setOpen(true)}
            disabled={balance < MIN_PAYOUT}
          >
            Demander un retrait
          </Button>
        }
      />

      {receipt && (
        <Notice tone="success">
          Demande de retrait enregistrée : <strong>{formatCurrency(Number(receipt.amountFCFA) || 0)}</strong> vers{" "}
          {paymentLabel(receipt.paymentMethod)} {receipt.phone}. Référence{" "}
          <strong>{receipt.transactionRef || receipt.id}</strong> — statut « En attente » jusqu'au traitement par SEN
          AURA TECH.
        </Notice>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        <StatCard
          icon={<Wallet className="h-5 w-5" />}
          value={<PriceDisplay amountFcfa={balance} />}
          label="Solde disponible"
          tone="gold"
        />
        <StatCard
          icon={<TrendingUp className="h-5 w-5" />}
          value={<PriceDisplay amountFcfa={earnings.totalEarnedFCFA} />}
          label="Gains des missions terminées"
          tone="success"
        />
        <StatCard
          icon={<ArrowDownToLine className="h-5 w-5" />}
          value={<PriceDisplay amountFcfa={earnings.paidOutFCFA} />}
          label="Retraits demandés"
          tone="navy"
        />
      </div>

      {balance < MIN_PAYOUT && !loading && (
        <p className="text-[13px] text-ink-600">
          Le retrait est possible à partir de {formatCurrency(MIN_PAYOUT)} de solde disponible.
        </p>
      )}

      <section className="space-y-3">
        <h3 className="text-[17px] font-bold text-navy-900">Historique des retraits</h3>
        <DataTable
          label="Historique des retraits"
          rows={payouts}
          rowKey={(p) => p.id || p.transactionRef}
          columns={columns}
          loading={loading}
          empty={
            <EmptyState
              icon={<Wallet className="h-5 w-5" />}
              title="Aucun retrait pour le moment"
              text="Vos demandes de retrait et leur statut apparaîtront ici."
            />
          }
        />
      </section>

      <Dialog
        open={open}
        onClose={closeDialog}
        title="Demander un retrait"
        description={`Solde disponible : ${formatCurrency(balance)}`}
      >
        <form onSubmit={submit} noValidate className="space-y-4">
          {error && <Notice tone="error">{error}</Notice>}
          <fieldset>
            <legend className="mb-1 text-[13px] font-semibold text-navy-900">Opérateur</legend>
            <div className="grid grid-cols-1 gap-2 min-[400px]:grid-cols-3">
              {METHODS.map((m) => (
                <label
                  key={m.id}
                  className={`flex cursor-pointer flex-col items-center gap-1 rounded-xl border px-2 py-3 text-center text-[13px] font-semibold transition-colors ${
                    method === m.id
                      ? "border-navy-900 bg-navy-50 text-navy-900"
                      : "border-ink-200 text-ink-700 hover:bg-ink-50"
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value={m.id}
                    checked={method === m.id}
                    onChange={() => setMethod(m.id)}
                    className="sr-only"
                  />
                  <Smartphone className="h-4 w-4" aria-hidden="true" />
                  {m.label}
                </label>
              ))}
            </div>
          </fieldset>
          <Input
            label="Montant (FCFA)"
            name="amountFCFA"
            error={form.errors.amountFCFA}
            required
            type="number"
            inputMode="numeric"
            min={MIN_PAYOUT}
            max={balance}
            step={500}
            value={amount}
            onChange={(e) => {
              setAmount(e.target.value);
              form.clearError("amountFCFA");
            }}
            hint={`Minimum ${formatCurrency(MIN_PAYOUT)} · maximum ${formatCurrency(balance)}`}
          />
          <PhoneInput
            label={`Numéro ${paymentLabel(method)}`}
            name="phone"
            required
            value={phone}
            error={form.errors.phone}
            onChange={(e) => {
              setPhone(e.target.value);
              form.clearError("phone");
            }}
          />
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="ghost" onClick={closeDialog}>
              Annuler
            </Button>
            <Button type="submit" variant="secondary" loading={sending}>
              Envoyer la demande
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
};
