/** Paiement en mode MANUEL : montant, numéro marchand, référence à rappeler, puis confirmation sur WhatsApp. */
import React from "react";
import { MessageCircle } from "lucide-react";
import { formatCurrency } from "@/config/constants";
import { Button, Notice } from "@/shared/ui";
import { openExternal } from "@/services/notifications/contact";
import type { PaymentDTO, PaymentStartDTO } from "@/services/api/contract/domains/payments.schemas";
import { paymentLabel } from "@/services/payments";
import { SummaryList } from "../forms/FormBlocks";

export const ManualPaymentInstructions: React.FC<{ payment: PaymentDTO; next: PaymentStartDTO }> = ({
  payment,
  next,
}) => (
  <div className="space-y-3">
    <SummaryList
      rows={[
        { label: "Montant à envoyer", value: formatCurrency(payment.amountFCFA) },
        { label: `Numéro marchand ${paymentLabel(payment.method)}`, value: next.merchantNumber || "—" },
        { label: "Référence à indiquer", value: payment.objectReference },
        { label: "Paiement", value: payment.reference },
      ]}
    />
    {next.instructions && <Notice tone="info">{next.instructions}</Notice>}
    <Button
      variant="secondary"
      fullWidth
      icon={<MessageCircle className="h-4 w-4" />}
      onClick={() => openExternal(next.url)}
    >
      Envoyer la confirmation sur WhatsApp
    </Button>
    <p className="text-center text-[12.5px] text-ink-500">
      Statut : en attente de confirmation par SEN AURA TECH. Vous le retrouvez dans votre espace.
    </p>
  </div>
);
