/**
 * « Mes formations » : régler une inscription EN ATTENTE DE PAIEMENT avec l'étape de paiement partagée
 * (objet COURSE, référence = identifiant de l'inscription). Le montant est celui fixé par le serveur ;
 * l'accès à la salle de classe s'ouvre dès que le paiement est confirmé.
 */
import React from "react";
import { PaymentStep } from "@/shared/components/payment";
import { Button, Dialog, PriceDisplay } from "@/shared/ui";

export interface EnrollmentToPay {
  enrollmentId: string;
  title: string;
  amountFCFA: number;
}

export const PayEnrollmentDialog: React.FC<{ enrollment: EnrollmentToPay | null; onClose: () => void }> = ({
  enrollment,
  onClose,
}) => (
  <Dialog
    open={!!enrollment}
    onClose={onClose}
    size="md"
    title="Régler mon inscription"
    description="Paiement par Wave ou Orange Money : votre accès est activé dès la confirmation du paiement."
    footer={
      <Button variant="ghost" onClick={onClose}>
        Payer plus tard
      </Button>
    }
  >
    {enrollment && (
      <div className="space-y-4">
        <p className="text-[14px] text-ink-700">
          Formation <span className="font-semibold text-navy-900">« {enrollment.title} »</span> :{" "}
          <PriceDisplay amountFcfa={enrollment.amountFCFA} className="text-[14px]" />.
          <span className="block text-[12.5px] text-ink-500">Référence : {enrollment.enrollmentId}</span>
        </p>
        <PaymentStep purpose="COURSE" reference={enrollment.enrollmentId} amountFCFA={enrollment.amountFCFA} />
      </div>
    )}
  </Dialog>
);
