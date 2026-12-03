/**
 * Page /paiement/simulation?paiement=<id> — MODE DÉMO UNIQUEMENT : joue la page de paiement de l'opérateur.
 * « Payer » / « Refuser » envoie le rappel signé (signature de démonstration) comme le ferait Wave / Orange Money,
 * puis renvoie le payeur sur /paiement/retour. En mode http (vrai backend), la page est indisponible.
 */
import React, { useState } from "react";
import { CheckCircle2, ShieldCheck, XCircle } from "lucide-react";
import { formatCurrency } from "@/config/constants";
import { IS_MOCK_API } from "@/services/api";
import { paymentsApi } from "@/services/api/endpoints/payments";
import { Badge, Button, Notice } from "@/shared/ui";
import { SummaryList } from "@/shared/components/forms/FormBlocks";
import { followPaymentStart, paymentLabel, pendingPayment } from "@/services/payments";
import { demoCallbackSignature, demoOperatorReference } from "@/services/payments/demo-callback";
import { PaymentLayout, usePaymentIdFromUrl } from "./PaymentLayout";
import { usePaymentTracking } from "./usePaymentTracking";

const SimulatedOperator: React.FC<{ id: string }> = ({ id }) => {
  const pending = pendingPayment(id);
  const { payment, error } = usePaymentTracking(id, pending?.phone, false);
  const [busy, setBusy] = useState<"SUCCES" | "ECHEC" | null>(null);
  const [failure, setFailure] = useState<string | null>(null);

  if (error) return <Notice tone="error">{error.status === 401 ? "Connectez-vous pour payer." : error.message}</Notice>;
  if (!payment) return <p className="text-[14px] text-ink-600">Chargement…</p>;

  const operator = payment.method === "orange_money" ? "orange-money" : "wave";
  const answer = async (status: "SUCCES" | "ECHEC") => {
    setBusy(status);
    setFailure(null);
    const body = {
      paymentReference: payment.reference,
      operatorReference: demoOperatorReference(operator),
      amountFCFA: payment.amountFCFA,
      currency: "XOF",
      status,
    };
    const res = await paymentsApi.operatorCallback(operator, body, demoCallbackSignature(operator, body));
    if (!res.ok) {
      setBusy(null);
      return setFailure(res.error || "Le rappel de l'opérateur simulé a été refusé.");
    }
    followPaymentStart({ mode: "redirect", url: `/paiement/retour?paiement=${encodeURIComponent(payment.id)}` });
  };

  return (
    <div className="space-y-4">
      <Badge tone="gold">{paymentLabel(payment.method)} — opérateur simulé (démo)</Badge>
      <SummaryList
        rows={[
          { label: "Bénéficiaire", value: "SEN AURA TECH" },
          { label: "Montant", value: formatCurrency(payment.amountFCFA) },
          { label: "Référence", value: payment.objectReference },
          { label: "Paiement", value: payment.reference },
        ]}
      />
      {payment.status !== "EN_ATTENTE" && (
        <Notice tone="info">Ce paiement n'est plus en attente : le rappel sera ignoré par le serveur.</Notice>
      )}
      {failure && <Notice tone="error">{failure}</Notice>}
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button
          variant="outline"
          icon={<XCircle className="h-4 w-4" />}
          loading={busy === "ECHEC"}
          disabled={!!busy}
          onClick={() => void answer("ECHEC")}
        >
          Refuser
        </Button>
        <Button
          variant="secondary"
          icon={<CheckCircle2 className="h-4 w-4" />}
          loading={busy === "SUCCES"}
          disabled={!!busy}
          onClick={() => void answer("SUCCES")}
        >
          Payer {formatCurrency(payment.amountFCFA)}
        </Button>
      </div>
      <p className="flex items-center gap-1.5 text-[12px] text-ink-500">
        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> Aucun argent réel : page de démonstration du site.
      </p>
    </div>
  );
};

export const PaymentSimulationPage: React.FC = () => {
  const id = usePaymentIdFromUrl();
  return (
    <PaymentLayout title="Page de paiement de l'opérateur">
      {!IS_MOCK_API ? (
        <Notice tone="warning">
          Page indisponible : l'opérateur simulé n'existe qu'en mode démonstration. Les paiements réels se font sur la
          page de Wave ou d'Orange Money.
        </Notice>
      ) : id === null ? null : id ? (
        <SimulatedOperator id={id} />
      ) : (
        <Notice tone="error">Lien de paiement incomplet.</Notice>
      )}
    </PaymentLayout>
  );
};
