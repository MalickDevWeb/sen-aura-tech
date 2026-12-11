import React from "react";
import { RefreshCw } from "lucide-react";
import { useRights } from "@/shared/shell";
import { Button, Tabs, Notice } from "@/shared/ui";
import { AdminSubTab, useAmbassadorAdmin } from "../../hooks/useAmbassadorAdmin";
import { AdminApplicationsTab } from "../../components/tabs/AdminApplicationsTab";
import { AdminAmbassadorsTab } from "../../components/tabs/AdminAmbassadorsTab";
import { AdminProspectsTab } from "../../components/tabs/AdminProspectsTab";
import { AdminPayoutsTab } from "../../components/tabs/AdminPayoutsTab";
import { AdminModals } from "./AdminModals";
import { AdminStatsRow } from "./AdminStatsRow";
import { useAdminActions } from "./useAdminActions";

/** Supervision du Programme Ambassadeurs (administration). Espace « Équipe » : seuls les onglets lisibles. */
export const AmbassadorAdminPage: React.FC = () => {
  const can = useRights({
    applications: ["ambassadeurs.candidatures", "lire"],
    prospects: ["ambassadeurs.prospects", "lire"],
    commissions: ["ambassadeurs.commissions", "lire"],
    payouts: ["ambassadeurs.retraits", "lire"],
  });
  const {
    adminSubTab: chosenSubTab,
    setAdminSubTab,
    isLoading,
    loadError,
    fetchAllData,
    removeApplication,
    applications,
    prospects,
    commissions,
    payouts,
    stats,
  } = useAmbassadorAdmin(can);
  const actions = useAdminActions(applications, prospects, fetchAllData, removeApplication);
  const {
    notify,
    noticeEl,
    setDetailsApp,
    setValidatingApp,
    setRejectingApp,
    setSuspendingApp,
    setCreateOpen,
    setProcessingPayout,
    handleChangeStatus,
    deleteApplication,
    deleteProspect,
  } = actions;

  const pendingApps = applications.filter((a) => a.status === "EN_ATTENTE");
  const activeAmbassadors = applications.filter((a) => a.status === "VALIDE");
  const pendingPayouts = payouts.filter((p) => p.status === "EN_ATTENTE");
  const subTabs = [
    can.applications && {
      id: "applications" as const,
      label: `Candidatures${pendingApps.length ? ` (${pendingApps.length})` : ""}`,
    },
    can.applications && { id: "ambassadors" as const, label: `Ambassadeurs & QR (${activeAmbassadors.length})` },
    can.prospects && { id: "prospects" as const, label: `Prospects (${prospects.length})` },
    (can.payouts || can.commissions) && {
      id: "payouts" as const,
      label: `Commissions & retraits${pendingPayouts.length ? ` (${pendingPayouts.length})` : ""}`,
    },
  ].filter((t): t is { id: AdminSubTab; label: string } => !!t);
  const allowed = subTabs.map((t) => t.id);
  const adminSubTab = allowed.includes(chosenSubTab) ? chosenSubTab : allowed[0];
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
      <AdminStatsRow
        stats={stats}
        activeAmbassadors={activeAmbassadors}
        pendingApps={pendingApps}
        prospects={prospects}
        pendingPayouts={pendingPayouts}
        setAdminSubTab={setAdminSubTab}
        allowed={allowed}
      />

      {subTabs.length > 1 && <Tabs<AdminSubTab> items={subTabs} value={adminSubTab} onChange={setAdminSubTab} />}

      {adminSubTab === "applications" && (
        <AdminApplicationsTab
          applications={applications}
          isLoading={isLoading}
          onDetails={setDetailsApp}
          onValidate={setValidatingApp}
          onReject={setRejectingApp}
          onDelete={deleteApplication}
        />
      )}
      {adminSubTab === "ambassadors" && (
        <AdminAmbassadorsTab
          applications={applications}
          isLoading={isLoading}
          onSuspend={setSuspendingApp}
          onReactivate={setValidatingApp}
          onDelete={deleteApplication}
          notify={notify}
        />
      )}
      {adminSubTab === "prospects" && (
        <AdminProspectsTab
          prospects={prospects}
          isLoading={isLoading}
          onCreate={() => setCreateOpen(true)}
          onChangeStatus={handleChangeStatus}
          onDeleteProspect={deleteProspect}
        />
      )}
      {adminSubTab === "payouts" && (
        <AdminPayoutsTab
          payouts={payouts}
          commissions={commissions}
          show={{ payouts: can.payouts, commissions: can.commissions }}
          isLoading={isLoading}
          onProcess={setProcessingPayout}
        />
      )}
      <AdminModals actions={actions} applications={applications} />
    </div>
  );
};
