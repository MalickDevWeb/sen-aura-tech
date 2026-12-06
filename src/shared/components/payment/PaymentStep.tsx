/**
 * Étape de paiement RÉUTILISABLE (commande panier, commande express, inscription Academy, et demain facture,
 * abonnement, devis…) : choix de l'opérateur parmi les moyens activés par l'admin, puis
 *   - mode AUTOMATIQUE : redirection vers la page de paiement de l'opérateur (retour sur /paiement/retour) ;
 *   - mode MANUEL : numéro marchand, montant, référence, date limite (commande), puis la capture du paiement envoyée
 *     sur WhatsApp (message prérempli) ; WhatsApp ne s'ouvre plus avant que le client ait payé.
 * Le montant affiché n'est qu'un rappel : le serveur encaisse le montant fixé par l'objet.
 */
import React, { useState } from "react";
import { ArrowRight, MessageCircle, Smartphone } from "lucide-react";
import { formatCurrency } from "@/config/constants";
import { Button, Chips, Notice } from "@/shared/ui";
import { openExternal, supportWhatsAppLink } from "@/services/notifications/contact";
import type {
  PaymentDTO,
  PaymentOperator,
  PaymentPurposeCode,
  PaymentStartDTO,
} from "@/services/api/contract/domains/payments.schemas";
import { followPaymentStart, initiateServerPayment, rememberPendingPayment } from "@/services/payments";
import { ManualPaymentInstructions } from "./ManualPaymentInstructions";
import { usePaymentMethods } from "./usePaymentMethods";

export interface PaymentStepProps {
  purpose: PaymentPurposeCode;
  /** Référence de l'objet payé (numéro de commande, d'inscription…) */
  reference: string;
  /** Rappel du montant (affichage) */
  amountFCFA: number;
  defaultMethod?: PaymentOperator;
  /** Téléphone du payeur sans compte (commande invitée) */
  phone?: string;
  onStarted?: (payment: PaymentDTO, next: PaymentStartDTO) => void;
  className?: string;
}

export const PaymentStep: React.FC<PaymentStepProps> = ({
  purpose,
  reference,
  amountFCFA,
  defaultMethod,
  phone,
  onStarted,
  className = "",
}) => {
  const { methods, loading } = usePaymentMethods();
  const [chosen, setChosen] = useState<PaymentOperator | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [manual, setManual] = useState<{ payment: PaymentDTO; next: PaymentStartDTO } | null>(null);

  const method =
    methods.find((m) => m.operator === chosen) ?? methods.find((m) => m.operator === defaultMethod) ?? methods[0];

  if (manual) return <ManualPaymentInstructions payment={manual.payment} next={manual.next} />;

  if (!loading && !method) {
    const text = `Bonjour SEN AURA TECH, je souhaite régler la référence ${reference} (${formatCurrency(amountFCFA)}).`;
    return (
      <Notice
        tone="warning"
        title="Paiement en ligne momentanément indisponible"
        action={
          <Button
            size="sm"
            variant="outline"
            icon={<MessageCircle className="h-4 w-4" />}
            onClick={() => openExternal(supportWhatsAppLink(text))}
          >
            WhatsApp
          </Button>
        }
      >
        Votre demande est enregistrée. Contactez-nous avec la référence {reference} pour la régler.
      </Notice>
    );
  }

  const pay = async () => {
    if (!method || busy) return;
    setBusy(true);
    setError(null);
    const r = await initiateServerPayment({ purpose, reference, method: method.operator, phone });
    if (!r.ok || !r.payment || !r.next) {
      setBusy(false);
      return setError(r.error || "Le paiement n'a pas pu démarrer.");
    }
    rememberPendingPayment({ paymentId: r.payment.id, phone, purpose, objectReference: reference });
    onStarted?.(r.payment, r.next);
    // Manuel : le client paie d'abord au numéro marchand, puis envoie sa capture (bouton WhatsApp des consignes).
    if (r.next.mode === "manual") {
      setBusy(false);
      return setManual({ payment: r.payment, next: r.next });
    }
    // Redirection : le bouton reste « en cours » jusqu'au départ vers l'opérateur.
    followPaymentStart(r.next);
  };

  const automatic = method?.mode === "AUTOMATIQUE";
  return (
    <div className={`space-y-3 ${className}`}>
      {methods.length > 1 && (
        <Chips<PaymentOperator>
          items={methods.map((m) => ({ id: m.operator, label: m.label }))}
          value={method?.operator ?? "wave"}
          onChange={setChosen}
        />
      )}
      {method && (
        <p className="flex items-start gap-2.5 rounded-2xl bg-navy-50 p-3 text-[13px] text-navy-800">
          <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-navy-700" aria-hidden="true" />
          {automatic
            ? `Paiement sur la page ${method.label}, confirmé automatiquement.`
            : `Numéro marchand ${method.label}${method.merchantNumber ? ` : ${method.merchantNumber}` : ""} · confirmé à réception.`}
        </p>
      )}
      {error && <Notice tone="error">{error}</Notice>}
      <Button
        variant="secondary"
        size="lg"
        fullWidth
        loading={busy || loading}
        iconRight={<ArrowRight className="h-4 w-4" />}
        onClick={pay}
      >
        {busy && automatic
          ? `Redirection vers ${method?.label}…`
          : `Payer ${formatCurrency(amountFCFA)}${method ? ` avec ${method.label}` : ""}`}
      </Button>
    </div>
  );
};
