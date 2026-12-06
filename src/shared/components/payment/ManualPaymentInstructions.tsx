/**
 * Paiement en mode MANUEL : montant, numéro marchand, référence, date limite (commande), puis la capture du paiement
 * envoyée sur WhatsApp avec un message prérempli (« Bonjour, voici la capture de mon paiement Wave de … »).
 */
import React from "react";
import { MessageCircle } from "lucide-react";
import { formatCurrency } from "@/config/constants";
import { useSystemConfig } from "@/config/system-config";
import { Button, Notice } from "@/shared/ui";
import { openExternal } from "@/services/notifications/contact";
import type { PaymentDTO, PaymentStartDTO } from "@/services/api/contract/domains/payments.schemas";
import { paymentLabel } from "@/services/payments";
import { SummaryList } from "../forms/FormBlocks";
import { captureLink, captureMessage, orderPaymentDeadline } from "./manualPayment";

const DEADLINE_FORMAT: Intl.DateTimeFormatOptions = {
  weekday: "long",
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
};

export const ManualPaymentInstructions: React.FC<{ payment: PaymentDTO; next: PaymentStartDTO }> = ({
  payment,
  next,
}) => {
  const config = useSystemConfig();
  const deadline = orderPaymentDeadline(payment, config.logistics?.unpaidOrderExpiryHours);
  const link = captureLink(next.url, captureMessage(payment));
  return (
    <div className="space-y-3">
      <SummaryList
        rows={[
          { label: "Montant à envoyer", value: formatCurrency(payment.amountFCFA) },
          { label: `Numéro marchand ${paymentLabel(payment.method)}`, value: next.merchantNumber || "—" },
          { label: "Référence à indiquer", value: payment.objectReference },
          { label: "Paiement", value: payment.reference },
        ]}
      />
      {deadline && (
        <Notice tone="warning" title={`Payez avant le ${deadline.toLocaleString("fr-FR", DEADLINE_FORMAT)}`}>
          Passé ce délai, la commande est annulée automatiquement.
        </Notice>
      )}
      {next.instructions && <Notice tone="info">{next.instructions}</Notice>}
      <p className="text-[13px] text-ink-600">
        Après avoir payé, faites une capture d&apos;écran du paiement et envoyez-la-nous :
      </p>
      <Button
        variant="secondary"
        fullWidth
        icon={<MessageCircle className="h-4 w-4" />}
        onClick={() => openExternal(link)}
      >
        Envoyer ma capture sur WhatsApp
      </Button>
      <p className="text-center text-[12.5px] text-ink-500">
        Statut : en attente de confirmation par SEN AURA TECH. Vous le retrouvez dans votre espace.
      </p>
    </div>
  );
};
