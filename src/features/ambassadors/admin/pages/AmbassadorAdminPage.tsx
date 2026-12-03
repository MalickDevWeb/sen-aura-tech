import React, { useMemo, useState } from "react";
import { RefreshCw, TrendingUp, UserCheck, UserPlus, Wallet } from "lucide-react";
import { Button, StatCard, Tabs, PriceDisplay, Notice, useNotice } from "@/shared/ui";
import type { AmbassadorApplicationDTO, AmbassadorProspectDTO, AmbassadorPayoutDTO } from "@/services/api/contracts";
import { ambassadorsApi } from "@/services/api/endpoints/ambassadors";
import { AdminSubTab, useAmbassadorAdmin } from "../hooks/useAmbassadorAdmin";
import { sumBy } from "../../constants/program";
import { AdminApplicationsTab } from "../components/tabs/AdminApplicationsTab";
import { AdminAmbassadorsTab } from "../components/tabs/AdminAmbassadorsTab";
import { AdminProspectsTab } from "../components/tabs/AdminProspectsTab";
import { AdminPayoutsTab } from "../components/tabs/AdminPayoutsTab";
import { AdminApplicationDetailsModal } from "../components/modals/AdminApplicationDetailsModal";
import { AdminValidationModal } from "../components/modals/AdminValidationModal";
import { AdminRejectionModal } from "../components/modals/AdminRejectionModal";
import { AdminSignDealModal } from "../components/modals/AdminSignDealModal";
import { AdminCreateProspectModal } from "../components/modals/AdminCreateProspectModal";
import { AdminProcessPayoutModal } from "../components/modals/AdminProcessPayoutModal";
import type { AdminActionResult } from "../types";

/** Matricule suivant libre (SAT-AMB-NNNN), proposé à la validation ; le serveur garantit l'unicité (409). */
function nextMatricule(apps: AmbassadorApplicationDTO[]): string {
  const max = apps.reduce((m, a) => Math.max(m, Number(/^SAT-AMB-(\d+)$/.exec(a.ambassadorCode || "")?.[1] || 0)), 0);
  return `SAT-AMB-${String(max + 1).padStart(4, "0")}`;
}

/** Supervision du Programme Ambassadeurs (administration). */
export const AmbassadorAdminPage: React.FC = () => {
  const {
    adminSubTab,
    setAdminSubTab,
    isLoading,
    loadError,
    fetchAllData,
    applications,
    prospects,
    commissions,
    payouts,
    stats,
  } = useAmbassadorAdmin();
  const { notify, noticeEl } = useNotice(6000);

  const [detailsApp, setDetailsApp] = useState<AmbassadorApplicationDTO | null>(null);
  const [validatingApp, setValidatingApp] = useState<AmbassadorApplicationDTO | null>(null);
  const [rejectingApp, setRejectingApp] = useState<AmbassadorApplicationDTO | null>(null);
  const [suspendingApp, setSuspendingApp] = useState<AmbassadorApplicationDTO | null>(null);
  const [signingProspect, setSigningProspect] = useState<AmbassadorProspectDTO | null>(null);
  /** Étape demandée à la signature : « Projet signé » ou directement « Payé » (commission validée). */
  const [signingStatus, setSigningStatus] = useState<"PROJET_SIGNE" | "PAYE">("PROJET_SIGNE");
  const [createOpen, setCreateOpen] = useState(false);
  const [processingPayout, setProcessingPayout] = useState<AmbassadorPayoutDTO | null>(null);
  const suggestedCode = useMemo(() => nextMatricule(applications), [applications]);

  /** Exécute un appel API ; en cas de succès : message, fermeture et rechargement. Jamais de faux succès. */
  const act = async (
    call: () => Promise<AdminActionResult & { data: any }>,
    okMsg: (data: any) => string,
    onOk?: () => void,
  ): Promise<AdminActionResult> => {
    const res = await call();
    if (res.ok) {
      onOk?.();
      notify("success", okMsg(res.data));
      void fetchAllData();
    }
    return res;
  };

  const pendingApps = applications.filter((a) => a.status === "EN_ATTENTE");
  const activeAmbassadors = applications.filter((a) => a.status === "VALIDE");
  const pendingPayouts = payouts.filter((p) => p.status === "EN_ATTENTE");

  const handleChangeStatus = async (id: string, status: string) => {
    const p = prospects.find((x) => x.id === id);
    if ((status === "PROJET_SIGNE" || status === "PAYE") && p && p.status !== "PROJET_SIGNE" && p.status !== "PAYE") {
      // Signature : montant + taux à saisir (génère la commission) ; « Payé » valide aussi la commission.
      setSigningStatus(status === "PAYE" ? "PAYE" : "PROJET_SIGNE");
      return setSigningProspect(p);
    }
    const res = await act(
      () => ambassadorsApi.setProspectStatus(id, { status: status as never }),
      (d) => d?.message || "Étape du prospect mise à jour.",
    );
    if (!res.ok) notify("error", res.error || "L'étape n'a pas pu être mise à jour.");
  };

  return (
    <div id="ambassador-admin-dashboard" className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[14.5px] text-ink-600">
          Validez les candidatures, gérez les matricules et QR codes, suivez les prospects et versez les commissions.
        </p>
        <Button
          variant="outline"
          size="sm"
          onClick={fetchAllData}
          disabled={isLoading}
          icon={<RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />}
          className="shrink-0"
        >
          Actualiser
        </Button>
      </div>

      {noticeEl ?? (loadError && <Notice tone="error">{loadError}</Notice>)}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          tone="navy"
          icon={<UserCheck className="h-5 w-5" />}
          value={stats?.totalAmbassadors ?? activeAmbassadors.length}
          label="Ambassadeurs actifs"
          onClick={() => setAdminSubTab("ambassadors")}
        />
        <StatCard
          tone="gold"
          icon={<UserPlus className="h-5 w-5" />}
          value={stats?.pendingApplications ?? pendingApps.length}
          label="Candidatures en attente"
          onClick={() => setAdminSubTab("applications")}
        />
        <StatCard
          tone="info"
          icon={<TrendingUp className="h-5 w-5" />}
          value={
            <PriceDisplay
              variant="amount"
              amountFcfa={stats?.totalPipelineFCFA ?? sumBy(prospects, (p) => p.estimatedBudgetFCFA)}
            />
          }
          label={`Pipeline (${prospects.length} prospects)`}
          onClick={() => setAdminSubTab("prospects")}
        />
        <StatCard
          tone="success"
          icon={<Wallet className="h-5 w-5" />}
          value={
            <PriceDisplay
              variant="amount"
              amountFcfa={stats?.pendingPayoutsAmountFCFA ?? sumBy(pendingPayouts, (p) => p.amountFCFA)}
            />
          }
          label={`À verser (${pendingPayouts.length} retraits)`}
          onClick={() => setAdminSubTab("payouts")}
        />
      </div>

      <Tabs<AdminSubTab>
        items={[
          { id: "applications", label: `Candidatures${pendingApps.length ? ` (${pendingApps.length})` : ""}` },
          { id: "ambassadors", label: `Ambassadeurs & QR (${activeAmbassadors.length})` },
          { id: "prospects", label: `Prospects (${prospects.length})` },
          {
            id: "payouts",
            label: `Commissions & retraits${pendingPayouts.length ? ` (${pendingPayouts.length})` : ""}`,
          },
        ]}
        value={adminSubTab}
        onChange={setAdminSubTab}
      />

      {adminSubTab === "applications" && (
        <AdminApplicationsTab
          applications={applications}
          isLoading={isLoading}
          onDetails={setDetailsApp}
          onValidate={setValidatingApp}
          onReject={setRejectingApp}
        />
      )}
      {adminSubTab === "ambassadors" && (
        <AdminAmbassadorsTab
          applications={applications}
          isLoading={isLoading}
          onSuspend={setSuspendingApp}
          onReactivate={setValidatingApp}
          notify={notify}
        />
      )}
      {adminSubTab === "prospects" && (
        <AdminProspectsTab
          prospects={prospects}
          isLoading={isLoading}
          onCreate={() => setCreateOpen(true)}
          onChangeStatus={handleChangeStatus}
        />
      )}
      {adminSubTab === "payouts" && (
        <AdminPayoutsTab
          payouts={payouts}
          commissions={commissions}
          isLoading={isLoading}
          onProcess={setProcessingPayout}
        />
      )}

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
    </div>
  );
};
