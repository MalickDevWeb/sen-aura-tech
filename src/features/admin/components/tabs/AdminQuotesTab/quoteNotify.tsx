/** Devis (admin) : « Prévenir sur WhatsApp » le client quand sa proposition est publiée. */
import React from "react";
import type { QuoteRequestDTO } from "@/services/api/contracts";
import { quoteProposalMessage } from "@/services/notifications";
import { WhatsAppNotifyButton } from "@/shared/components/WhatsAppNotifyButton";

/** Bouton du bandeau de succès, juste après la publication de la proposition. */
export const quoteNotifyButton = (q: QuoteRequestDTO) => (
  <WhatsAppNotifyButton phone={q.userPhone} message={quoteProposalMessage(q.userName, q.id)} />
);
