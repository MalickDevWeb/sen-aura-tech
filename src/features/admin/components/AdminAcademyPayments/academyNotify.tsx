/** Academy (admin) : « Prévenir sur WhatsApp » l'apprenant (inscription) ou le formateur (retrait) après la décision. */
import React from "react";
import { formatCurrency } from "@/config/constants";
import type { AdminEnrollmentDTO, AdminTrainerPayoutDTO } from "@/services/api/contract/domains/admin";
import {
  enrollmentRefusedMessage,
  enrollmentValidatedMessage,
  payoutPaidMessage,
  payoutRejectedMessage,
} from "@/services/notifications";
import { PAYOUT_METHOD_LABELS } from "@/shared/components/payment";
import { WhatsAppNotifyButton } from "@/shared/components/WhatsAppNotifyButton";

export const enrollmentNotifyButton = (e: AdminEnrollmentDTO, decision: "VALIDER" | "REFUSER") => (
  <WhatsAppNotifyButton
    phone={e.phone}
    message={
      decision === "VALIDER"
        ? enrollmentValidatedMessage(e.studentName, e.courseTitle)
        : enrollmentRefusedMessage(e.studentName, e.courseTitle)
    }
  />
);

export const trainerPayoutNotifyButton = (
  p: AdminTrainerPayoutDTO,
  data: { decision: "PAYE" | "REJETE"; transactionRef?: string; note?: string },
) => {
  const amount = formatCurrency(p.amountFCFA);
  const name = p.trainerName ?? "";
  const message =
    data.decision === "PAYE"
      ? payoutPaidMessage(name, amount, PAYOUT_METHOD_LABELS[p.method] ?? p.method, data.transactionRef)
      : payoutRejectedMessage(name, amount, data.note);
  return <WhatsAppNotifyButton phone={p.phone} message={message} />;
};
