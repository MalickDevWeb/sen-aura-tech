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
          )
        }
      />
    </>
  );
};
