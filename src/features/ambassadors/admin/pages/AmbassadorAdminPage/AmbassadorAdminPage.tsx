import React from "react";
import { RefreshCw } from "lucide-react";
import { Button, Tabs, Notice } from "@/shared/ui";
import { AdminSubTab, useAmbassadorAdmin } from "../../hooks/useAmbassadorAdmin";
import { AdminApplicationsTab } from "../../components/tabs/AdminApplicationsTab";
import { AdminAmbassadorsTab } from "../../components/tabs/AdminAmbassadorsTab";
import { AdminProspectsTab } from "../../components/tabs/AdminProspectsTab";
import { AdminPayoutsTab } from "../../components/tabs/AdminPayoutsTab";
import { AdminModals } from "./AdminModals";
import { AdminStatsRow } from "./AdminStatsRow";
import { useAdminActions } from "./useAdminActions";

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
  const actions = useAdminActions(applications, prospects, fetchAllData);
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
  } = actions;

  const pendingApps = applications.filter((a) => a.status === "EN_ATTENTE");
  const activeAmbassadors = applications.filter((a) => a.status === "VALIDE");
  const pendingPayouts = payouts.filter((p) => p.status === "EN_ATTENTE");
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
      />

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
      <AdminModals actions={actions} applications={applications} />
    </div>
  );
};
