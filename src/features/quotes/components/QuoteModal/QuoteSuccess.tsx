/** Écran de confirmation après l envoi d un devis. */
import React from "react";
import { Button } from "@/shared/ui";
import { FormNotice, SuccessPanel, SummaryList } from "@/shared/components/forms/FormBlocks";

/** État de succès, affiché dans la même fenêtre une fois la demande enregistrée par l'API. */
export const QuoteSuccess: React.FC<{
  reference: string;
  rows: { label: React.ReactNode; value: React.ReactNode }[];
  onSeeQuotes: () => void;
  onClose: () => void;
}> = ({ reference, rows, onSeeQuotes, onClose }) => (
  <div className="space-y-6 pt-2">
    <SuccessPanel title="Demande de devis envoyée">
      Référence <strong className="font-bold text-navy-900">{reference}</strong>. Nos équipes étudient votre besoin et
      reviennent vers vous rapidement.
    </SuccessPanel>
    <SummaryList rows={rows} />
    <FormNotice tone="info">
      Réponse sous 24 h ouvrées. Le devis PDF officiel sera disponible dans votre espace client après validation.
    </FormNotice>
    <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
      <Button variant="ghost" onClick={onClose}>
        Fermer
      </Button>
      <Button onClick={onSeeQuotes} data-autofocus>
        Voir mes devis
      </Button>
    </div>
  </div>
);
