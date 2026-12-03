/**
 * Page /paiement/retour?paiement=<id> : retour du payeur après la page de l'opérateur (Wave, Orange Money, ou
 * opérateur simulé en démo). Suit le paiement jusqu'à sa confirmation par le rappel signé de l'opérateur.
 */
import React from "react";
import { Loader2, RefreshCw, XCircle } from "lucide-react";
import { formatCurrency } from "@/config/constants";
import { Button, Notice } from "@/shared/ui";
import { useSiteNav } from "@/shared/state/SiteNavContext";
import { getSession } from "@/shared/shell";
import { SuccessPanel, SummaryList } from "@/shared/components/forms/FormBlocks";
import { CONFIRMED_BY_LABELS, PAYMENT_PURPOSE_LABELS, PaymentStep } from "@/shared/components/payment";
import { paymentLabel, pendingPayment } from "@/services/payments";
import { PaymentLayout, usePaymentIdFromUrl } from "./PaymentLayout";
import { usePaymentTracking } from "./usePaymentTracking";

export const PaymentReturnPage: React.FC = () => {
  const nav = useSiteNav();
  const urlId = usePaymentIdFromUrl();
  const id = urlId ?? "";
  const pending = id ? pendingPayment(id) : null;
  const { payment, error, timedOut, checking, check } = usePaymentTracking(id, pending?.phone);
  const loggedIn = getSession().isLoggedIn;
  const next = loggedIn ? (
    <Button onClick={() => nav.navigate("dashboard")}>Voir dans mon espace</Button>
  ) : (
    <Button onClick={() => nav.navigate(payment?.purpose === "COURSE" ? "academy" : "boutique")}>Continuer</Button>
  );

  if (urlId === "")
    return (
      <PaymentLayout title="Suivi du paiement">
        <Notice tone="error">Lien de paiement incomplet.</Notice>
      </PaymentLayout>
    );

  if (error && !payment) {
    return (
      <PaymentLayout title="Suivi du paiement">
        <Notice
          tone={error.status === 401 ? "info" : "error"}
          action={
            error.status === 401 ? (
              <Button size="sm" onClick={() => nav.openAuth()}>
                Se connecter
              </Button>
            ) : undefined
          }
        >
          {error.status === 401 ? "Connectez-vous pour suivre ce paiement." : error.message}
        </Notice>
      </PaymentLayout>
    );
  }

  if (!payment) {
    return (
      <PaymentLayout title="Suivi du paiement">
        <p className="flex items-center gap-2 text-[14px] text-ink-600">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Lecture du paiement…
        </p>
      </PaymentLayout>
    );
  }

  const rows = [
    { label: PAYMENT_PURPOSE_LABELS[payment.purpose], value: payment.objectReference },
    { label: "Montant", value: formatCurrency(payment.amountFCFA) },
    { label: "Moyen", value: paymentLabel(payment.method) },
    { label: "Paiement", value: payment.reference },
    ...(payment.operatorReference ? [{ label: "Transaction", value: payment.operatorReference }] : []),
  ];
  const confirmed = ["CONFIRME", "PARTIELLEMENT_REMBOURSE", "REMBOURSE"].includes(payment.status);

  if (confirmed) {
    return (
      <PaymentLayout title="Paiement confirmé">
        <SuccessPanel title="Merci, votre paiement est confirmé">
          Confirmé {payment.confirmedBy ? CONFIRMED_BY_LABELS[payment.confirmedBy] : ""}
          {payment.purpose === "ORDER" ? " : votre commande part en préparation." : "."}
        </SuccessPanel>
        <SummaryList rows={rows} className="mt-5" />
        <div className="mt-5 flex justify-end">{next}</div>
      </PaymentLayout>
    );
  }

  if (payment.status === "ECHOUE" || payment.status === "ANNULE") {
    return (
      <PaymentLayout title="Paiement non abouti">
        <SuccessPanel
          title="Le paiement n'a pas abouti"
          icon={<XCircle className="h-7 w-7 text-danger-500" aria-hidden="true" />}
        >
          {payment.status === "ANNULE"
            ? "Ce paiement a été annulé."
            : payment.failureReason || "Aucun montant n'a été débité."}
        </SuccessPanel>
        <SummaryList rows={rows} className="my-5" />
        {payment.status === "ECHOUE" && (
          <PaymentStep
            purpose={payment.purpose}
            reference={payment.objectReference}
            amountFCFA={payment.amountFCFA}
            defaultMethod={payment.method}
            phone={pending?.phone}
          />
        )}
      </PaymentLayout>
    );
  }

  return (
    <PaymentLayout title="Paiement en cours de confirmation">
      <p className="mb-4 flex items-start gap-2 text-[14px] text-ink-600">
        {!timedOut && <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />}
        {timedOut
          ? "La confirmation de l'opérateur prend plus de temps que prévu. Vous pouvez vérifier à nouveau ; le statut se met aussi à jour dans votre espace."
          : `Nous attendons la confirmation de ${paymentLabel(payment.method)}. Ne fermez pas cette page.`}
      </p>
      <SummaryList rows={rows} />
      <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        {next}
        <Button
          variant="outline"
          icon={<RefreshCw className="h-4 w-4" />}
          loading={checking}
          onClick={() => void check()}
        >
          Vérifier
        </Button>
      </div>
    </PaymentLayout>
  );
};
