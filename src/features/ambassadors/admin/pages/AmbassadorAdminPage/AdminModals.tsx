/** Programme Ambassadeurs (admin) : fenêtres de détail, validation, refus, suspension, signature, prospect et versement. */
import React from "react";
import type { AmbassadorApplicationDTO } from "@/services/api/contracts";
import { ambassadorsApi } from "@/services/api/endpoints/ambassadors";
import { AdminApplicationDetailsModal } from "../../components/modals/AdminApplicationDetailsModal";
import { AdminValidationModal } from "../../components/modals/AdminValidationModal";
import { AdminRejectionModal } from "../../components/modals/AdminRejectionModal";
import { AdminSignDealModal } from "../../components/modals/AdminSignDealModal";
import { AdminCreateProspectModal } from "../../components/modals/AdminCreateProspectModal";
import { AdminProcessPayoutModal } from "../../components/modals/AdminProcessPayoutModal";
import type { useAdminActions } from "./useAdminActions";
import { formatCurrency } from "@/config/constants";
import { WhatsAppNotifyButton } from "@/shared/components/WhatsAppNotifyButton";
import { PAYOUT_METHOD_LABELS } from "@/shared/components/payment";
import {
  ambassadorRefusedMessage,
  ambassadorSuspendedMessage,
  ambassadorValidatedMessage,
  payoutPaidMessage,
  payoutRejectedMessage,
} from "@/services/notifications";

/** Libellé du moyen de versement (« Wave », « Orange Money »…), jamais le code brut. */
const methodLabel = (m: string) =>
  (PAYOUT_METHOD_LABELS as Record<string, string>)[m] ?? (m === "VIREMENT_BANCAIRE" ? "virement bancaire" : m);

interface AdminModalsProps {
  actions: ReturnType<typeof useAdminActions>;
  applications: AmbassadorApplicationDTO[];
}

export const AdminModals: React.FC<AdminModalsProps> = ({ actions, applications }) => {
  const {
    detailsApp,
    setDetailsApp,
    validatingApp,
    setValidatingApp,
    rejectingApp,
    setRejectingApp,
    suspendingApp,
    setSuspendingApp,
    signingProspect,
    setSigningProspect,
    signingStatus,
    createOpen,
    setCreateOpen,
    processingPayout,
    setProcessingPayout,
    suggestedCode,
    act,
  } = actions;

  return (
    <>
      <AdminApplicationDetailsModal
        app={detailsApp}
        onClose={() => setDetailsApp(null)}
        onValidate={(a) => {
          setDetailsApp(null);
          setValidatingApp(a);
        }}
        onReject={(a) => {
          setDetailsApp(null);
          setRejectingApp(a);
        }}
      />
      <AdminValidationModal
        app={validatingApp}
        suggestedCode={suggestedCode}
        onClose={() => setValidatingApp(null)}
        onConfirm={(body) =>
          act(
            () => ambassadorsApi.decideApplication(validatingApp!.id, body),
            (d) =>
              `${validatingApp!.fullName} est ambassadeur actif (matricule ${d?.application?.ambassadorCode ?? body.ambassadorCode}).`,
            () => setValidatingApp(null),
            (d) => (
              <WhatsAppNotifyButton
                phone={validatingApp!.phone}
                message={ambassadorValidatedMessage(
                  validatingApp!.fullName,
                  d?.application?.ambassadorCode ?? body.ambassadorCode,
                )}
              />
            ),
          )
        }
      />
      <AdminRejectionModal
        app={rejectingApp}
        mode="reject"
        onClose={() => setRejectingApp(null)}
        onConfirm={(body) =>
          act(
            () => ambassadorsApi.decideApplication(rejectingApp!.id, body),
            () => `Candidature de ${rejectingApp!.fullName} refusée.`,
            () => setRejectingApp(null),
            () => (
              <WhatsAppNotifyButton
                phone={rejectingApp!.phone}
                message={ambassadorRefusedMessage(rejectingApp!.fullName, body.feedbackNotes)}
              />
            ),
          )
        }
      />
      <AdminRejectionModal
        app={suspendingApp}
        mode="suspend"
        onClose={() => setSuspendingApp(null)}
        onConfirm={(body) =>
          act(
            () => ambassadorsApi.decideApplication(suspendingApp!.id, body),
            () => `Matricule ${suspendingApp!.ambassadorCode} suspendu : carte et QR code affichés « inactif ».`,
            () => setSuspendingApp(null),
            () => (
              <WhatsAppNotifyButton
                phone={suspendingApp!.phone}
                message={ambassadorSuspendedMessage(
                  suspendingApp!.fullName,
                  suspendingApp!.ambassadorCode,
                  body.feedbackNotes,
                )}
              />
            ),
          )
        }
      />
      <AdminSignDealModal
        prospect={signingProspect}
        paid={signingStatus === "PAYE"}
        onClose={() => setSigningProspect(null)}
        onConfirm={(amount, rate) =>
          act(
            () =>
              ambassadorsApi.setProspectStatus(signingProspect!.id, {
                status: signingStatus,
                signedAmountFCFA: amount,
                commissionRatePercent: rate,
              }),
            () =>
              signingStatus === "PAYE"
                ? `Contrat ${signingProspect!.companyName} enregistré et payé : commission validée.`
                : `Contrat ${signingProspect!.companyName} enregistré, commission générée (validée au paiement du client).`,
            () => setSigningProspect(null),
          )
        }
      />
      <AdminCreateProspectModal
        open={createOpen}
        applications={applications}
        onClose={() => setCreateOpen(false)}
        onConfirm={(body) =>
          act(
            () => ambassadorsApi.createProspect(body),
            (d) => d?.message || `Prospect ${body.companyName} enregistré.`,
            () => setCreateOpen(false),
          )
        }
      />
      <AdminProcessPayoutModal
        payout={processingPayout}
        onClose={() => setProcessingPayout(null)}
        onConfirm={(body) =>
          act(
            () => ambassadorsApi.processPayout(processingPayout!.id, body),
            (d) =>
              d?.message ||
              (body.decision === "REJETE" ? "Demande rejetée." : `Versement enregistré (réf. ${body.transactionRef}).`),
            () => setProcessingPayout(null),
            () => {
              const p = processingPayout!;
              const amount = formatCurrency(p.amountFCFA);
              const message =
                body.decision === "REJETE"
                  ? payoutRejectedMessage(p.ambassadorName, amount, body.notes)
                  : payoutPaidMessage(p.ambassadorName, amount, methodLabel(p.payoutMethod), body.transactionRef);
              return <WhatsAppNotifyButton phone={p.payoutPhone} message={message} />;
            },
          )
        }
      />
    </>
  );
};
